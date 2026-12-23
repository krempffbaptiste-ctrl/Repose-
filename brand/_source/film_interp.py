"""Reconstruit un plan à 30 images/s à partir des images clés de film.py.
Chaque pixel est replacé en 3D (lancer de rayons), puis relu dans les deux images clés voisines.
Usage: python film_interp.py DIR shot OUT.mp4 [loop]      (pip install embreex opencv-python-headless)
"""
import sys,os,glob,subprocess,numpy as np,cv2
from concurrent.futures import ThreadPoolExecutor
from embreex import rtcore_scene as rs
from embreex.mesh_construction import TriangleMesh
D,S,OUT=sys.argv[1:4]; LOOP=len(sys.argv)>4
g=np.load(f"{D}/geo.npz"); scn=rs.EmbreeScene(); TriangleMesh(scn,g["tri"].astype(np.float32)); P=g[S]
keys=sorted(int(f[-7:-4]) for f in glob.glob(f"{D}/{S}_*.jpg")); I={k:cv2.imread(f"{D}/{S}_{k:03d}.jpg") for k in keys}
H,W=I[keys[0]].shape[:2]; X,Y=np.meshgrid(np.arange(W)+.5,np.arange(H)+.5)
def depth(m):
    M=m[:16].reshape(4,4); k=36/m[16]; d=np.stack([(X/W-.5)*k,(.5-Y/H)*k*H/W,-np.ones_like(X)],-1)@M[:3,:3].T
    d=d.reshape(-1,3).astype(np.float32); o=np.tile(M[:3,3],(len(d),1)).astype(np.float32)
    t=scn.run(o,d,query="DISTANCE").reshape(H,W); t=np.where(t>90,90,t).astype(np.float32)
    return t,M[:3,3]+d.reshape(H,W,3)*t[...,None]
Z={k:depth(P[k])[0] for k in keys}
def warp(k,pts):
    m=P[k]; M=m[:16].reshape(4,4); q=(pts-M[:3,3])@M[:3,:3]; z=np.maximum(-q[...,2],1e-3); f=m[16]/36*W
    u=(q[...,0]/z*f+W/2-.5).astype(np.float32); v=(-q[...,1]/z*f+H/2-.5).astype(np.float32)
    c=cv2.remap(I[k],u,v,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    zk=cv2.remap(Z[k],u,v,cv2.INTER_NEAREST,borderValue=-1)
    ok=((abs(zk-z)<.03+.02*z)&(q[...,2]<0)&(u>=0)&(v>=0)&(u<=W-1)&(v<=H-1)).astype(np.float32)
    return c,cv2.GaussianBlur(cv2.erode(ok,np.ones((3,3))),(5,5),0)*ok+ok*.02
def frame(i):
    if i in I: return I[i]
    a=max(k for k in keys if k<i); b=min(k for k in keys if k>i); u=(i-a)/(b-a); _,p=depth(P[i])
    ca,wa=warp(a,p); cb,wb=warp(b,p); wa=wa*(1-u)+1e-6; wb=wb*u+1e-6; s=wa+wb
    o=np.clip((ca*wa[...,None]+cb*wb[...,None])/s[...,None],0,255).astype(np.uint8); hole=(s<2e-3).astype(np.uint8)
    return cv2.inpaint(o,cv2.dilate(hole,np.ones((3,3))),4,cv2.INPAINT_TELEA) if hole.any() else o
ff=subprocess.Popen(["ffmpeg","-y","-loglevel","error","-f","rawvideo","-pix_fmt","bgr24","-s",f"{W}x{H}","-r","30","-i","-","-an","-c:v","libx264","-preset","slow","-crf","23","-g","15","-pix_fmt","yuv420p","-movflags","+faststart",OUT],stdin=subprocess.PIPE)
F=[]
with ThreadPoolExecutor(3) as ex:
    for im in ex.map(frame,range(keys[0],keys[-1]+1)):
        ff.stdin.write(im.tobytes()); LOOP and F.append(im)
for im in F[-2:0:-1]: ff.stdin.write(im.tobytes())
ff.stdin.close(); ff.wait(); print(S,"ok",os.path.getsize(OUT))
