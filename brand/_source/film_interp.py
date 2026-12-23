"""Reconstruit un plan fluide à partir des images clés de film.py.
Chaque sous-pixel (2x2) est replacé en 3D par lancer de rayons, puis relu dans les images clés
les plus proches ; ce qui est caché dans l'une est cherché dans la suivante.
Usage: python film_interp.py DIR shot OUT.mp4 [loop] [fps=30|60] [part=a:b]      (pip install embreex opencv-python-headless)
"""
import sys,os,glob,subprocess,numpy as np,cv2
from concurrent.futures import ThreadPoolExecutor
from embreex import rtcore_scene as rs
from embreex.mesh_construction import TriangleMesh
cv2.setNumThreads(1)
D,S,OUT=sys.argv[1:4]; O=sys.argv[4:]; LOOP="loop" in O; FPS=60 if "fps=60" in O else 30
g=np.load(f"{D}/geo.npz"); scn=rs.EmbreeScene(); TriangleMesh(scn,g["tri"].astype(np.float32)); P=g[S]
keys=sorted(int(f[-7:-4]) for f in glob.glob(f"{D}/{S}_*.jpg")); I={k:cv2.imread(f"{D}/{S}_{k:03d}.jpg") for k in keys}
H,W=I[keys[0]].shape[:2]
def grid(n):
    x=(np.arange(W*n,dtype=np.float32)+.5)/n; y=(np.arange(H*n,dtype=np.float32)+.5)/n; return np.meshgrid(x,y)
G1,G2=grid(1),grid(2)
def pose(t):
    a=int(t); u=t-a
    if u==0: return P[a]
    m=P[a]*(1-u)+P[a+1]*u; M=m[:16].reshape(4,4); U,_,V=np.linalg.svd(M[:3,:3]); M[:3,:3]=U@V; return m
def rays(m,G):
    X,Y=G; M=m[:16].reshape(4,4).astype(np.float32); k=np.float32(36/m[16])
    d=np.stack([(X/W-.5)*k,(.5-Y/H)*k*H/W,-np.ones_like(X)],-1)@M[:3,:3].T; f=d.reshape(-1,3)
    t=scn.run(np.broadcast_to(M[:3,3],f.shape).copy(),f,query="DISTANCE").reshape(X.shape); t=np.where(t>90,90,t).astype(np.float32)
    return t,M[:3,3]+d*t[...,None]
Z={}; E={}
for k in keys:
    z=Z[k]=rays(P[k],G1)[0]; lo=cv2.erode(z,np.ones((3,3))); hi=cv2.dilate(z,np.ones((3,3)))
    lap=np.abs(cv2.Laplacian(1/z,cv2.CV_32F))*z   # rupture de profondeur : le pixel mélange deux objets
    E[k]=cv2.dilate((lap>.02).astype(np.float32),np.ones((3,3)))
def warp(k,p):
    m=P[k]; M=m[:16].reshape(4,4).astype(np.float32); q=(p-M[:3,3])@M[:3,:3]; z=np.maximum(-q[...,2],1e-3); f=np.float32(m[16]/36*W)
    u=q[...,0]/z*f+W/2-.5; v=-q[...,1]/z*f+H/2-.5
    ok=(q[...,2]<0)&(u>=0)&(v>=0)&(u<=W-1)&(v<=H-1)
    ok&=np.abs(cv2.remap(Z[k],u,v,cv2.INTER_NEAREST,borderValue=-9)-z)<.015+.012*z
    c=cv2.remap(I[k],u,v,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    return c,ok*(1-.985*cv2.remap(E[k],u,v,cv2.INTER_LINEAR))
def frame(t):
    _,p=rays(pose(t),G2); near=sorted(keys,key=lambda k:abs(k-t)); a=[k for k in near if k<=t][:1]; b=[k for k in near if k>t][:1]
    use=a+b; rest=[k for k in near if k not in use][:5]; num=np.zeros(p.shape,np.float32); den=np.full(p.shape[:2],1e-9,np.float32); L=(b[0]-a[0]) if a and b else 1
    for i,k in enumerate(use+rest):
        c,w=warp(k,p)
        if i<len(use): x=1-abs(k-t)/L; w=w*(x*x*(3-2*x)+1e-4)
        else: w=w*np.where(den<.012,1e-3/(i+1),0)
        w=w.astype(np.float32); num+=c*w[...,None]; den+=w
        if i+1>=len(use) and (den<.012).mean()<2e-4: break
    o=num/den[...,None]; miss=(den<1e-7).astype(np.uint8)
    o=np.clip(o,0,255); s=cv2.resize(o,(W,H),interpolation=cv2.INTER_AREA)
    h=cv2.resize(miss,(W,H),interpolation=cv2.INTER_AREA); s=np.clip(s+.35*(s-cv2.GaussianBlur(s,(0,0),1)),0,255).astype(np.uint8)
    return cv2.inpaint(s,h,3,cv2.INPAINT_TELEA) if h.any() else s
if __name__=="__main__":
    n=(keys[-1]-keys[0])*FPS//30+1; T=[keys[0]+i*30/FPS for i in range(n)]
    part=[o[5:] for o in O if o.startswith("part=")]
    if part: a,b=map(int,part[0].split(":")); T=T[a:b]
    if "test" in O:
        for t in T: cv2.imwrite(OUT%int(t*10),frame(t))
        sys.exit()
    ff=subprocess.Popen(["ffmpeg","-y","-loglevel","error","-f","rawvideo","-pix_fmt","bgr24","-s",f"{W}x{H}","-r",str(FPS),"-i","-","-an","-c:v","libx264","-preset","slow","-crf","20","-g",str(FPS),"-pix_fmt","yuv420p","-vf","scale=out_color_matrix=bt709","-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709","-movflags","+faststart",OUT],stdin=subprocess.PIPE)
    F=[]
    with ThreadPoolExecutor(4) as ex:
        for i in range(0,len(T),8):
            for im in ex.map(frame,T[i:i+8]): ff.stdin.write(im.tobytes()); LOOP and F.append(im)
    for im in F[-2:0:-1]: ff.stdin.write(im.tobytes())
    ff.stdin.close(); ff.wait(); print(S,"ok",os.path.getsize(OUT))
