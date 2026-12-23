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
MX=np.float32([1.925,3.925,5.925,7.925,9.925,12.925])
def mirror(p): return (p[...,1]>8.001)&(p[...,1]<8.699)&(p[...,2]>1.001)&(p[...,2]<1.899)&(np.abs(p[...,0,None]-MX).min(-1)<.002)
def rays(m,G):
    X,Y=G; M=m[:16].reshape(4,4).astype(np.float32); k=np.float32(36/m[16])
    d=np.stack([(X/W-.5)*k,(.5-Y/H)*k*H/W,-np.ones_like(X)],-1)@M[:3,:3].T; f=d.reshape(-1,3)
    t=scn.run(np.broadcast_to(M[:3,3],f.shape).copy(),f,query="DISTANCE").reshape(X.shape); t=np.where(t>90,90,t).astype(np.float32)
    p=M[:3,3]+d*t[...,None]; n=mirror(p)
    if n.any():   # miroirs des cabines (plans x constants) : on suit le rayon réfléchi et on garde le point virtuel
        q=p[n].copy(); e=d[n]*np.float32([-1,1,1]); q[:,0]+=np.sign(e[:,0])*1e-3; u=scn.run(q,e.copy(),query="DISTANCE"); u=np.where(u>90,90,u).astype(np.float32)
        t[n]+=u; p[n]+=d[n]*u[:,None]
    return t,p
Z={}; E={}
for k in keys:
    z=Z[k]=rays(P[k],G1)[0]; lo=cv2.erode(z,np.ones((3,3))); hi=cv2.dilate(z,np.ones((3,3)))
    lap=np.abs(cv2.Laplacian(1/z,cv2.CV_32F))*z   # rupture de profondeur : le pixel mélange deux objets
    E[k]=cv2.dilate((lap>.02).astype(np.float32),np.ones((3,3)))
def warp(k,p):
    """Couleur de la clé k aux points p, visibilité, et part « bord » (pixel qui mélange deux objets)."""
    m=P[k]; M=m[:16].reshape(4,4).astype(np.float32); q=(p-M[:3,3])@M[:3,:3]; z=np.maximum(-q[...,2],1e-3); f=np.float32(m[16]/36*W)
    u=q[...,0]/z*f+W/2-.5; v=-q[...,1]/z*f+H/2-.5
    ok=(q[...,2]<0)&(u>=0)&(v>=0)&(u<=W-1)&(v<=H-1)
    ok&=np.abs(cv2.remap(Z[k],u,v,cv2.INTER_NEAREST,borderValue=-9)-z)<.015+.012*z
    return cv2.remap(I[k],u,v,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE),ok,cv2.remap(E[k],u,v,cv2.INTER_LINEAR)
OFF=sorted(((x,y) for x in range(-9,10) for y in range(-9,10) if 0<x*x+y*y<82 and (x+y)%2==0),key=lambda o:o[0]**2+o[1]**2)
def frame(t):
    z,p=rays(pose(t),G2); h,w=z.shape; near=sorted(keys,key=lambda k:abs(k-t)); a=[k for k in near if k<=t][:1]; b=[k for k in near if k>t][:1]
    use=a+b; rest=[k for k in near if k not in use][:5]; L=(b[0]-a[0]) if a and b else 1
    num=np.zeros(p.shape,np.float32); den=np.zeros((h,w),np.float32); dn=num.copy(); dd=den.copy()   # propre / de secours
    for k in use:
        c,ok,e=warp(k,p); x=1-abs(k-t)/L; g=ok*(x*x*(3-2*x)+1e-3)
        q=(g*np.clip(1-3*e,0,1)).astype(np.float32); num+=c*q[...,None]; den+=q; g=g.astype(np.float32); dn+=c*g[...,None]; dd+=g
    for k in rest:   # ce qui était caché : on le cherche dans les autres clés, seulement là où il manque
        yy,xx=np.nonzero(den<2e-4)
        if len(yy)<500: break
        n=(len(yy)+999)//1000*1000; yy=np.resize(yy,n); xx=np.resize(xx,n); c,ok,e=warp(k,p[yy,xx].reshape(-1,1000,3))
        c=c.reshape(-1,3); ok=ok.ravel(); g=ok&(e.ravel()<.05); num[yy[g],xx[g]]=c[g]; den[yy[g],xx[g]]=1
        g=ok&(dd[yy,xx]<1e-7); dn[yy[g],xx[g]]=c[g]; dd[yy[g],xx[g]]=1
    o=np.divide(num,den[...,None],out=np.zeros_like(num),where=den[...,None]>=2e-4); good=den>=2e-4
    yy,xx=np.nonzero(~good); sn=np.zeros((len(yy),3),np.float32); sd=np.zeros(len(yy),np.float32); z0=z[yy,xx]
    for part in (OFF[:18],OFF[18:]):   # bords : on prolonge la même surface depuis ses voisins sûrs, d'abord les plus proches
        r=np.nonzero(sd<1e-5)[0]; Y,X,z1=yy[r],xx[r],z0[r]; tn=np.zeros((len(r),3),np.float32); td=np.zeros(len(r),np.float32)
        for dx,dy in part:
            y=np.clip(Y+dy,0,h-1); x=np.clip(X+dx,0,w-1); g=(good[y,x]&(np.abs(z[y,x]-z1)<.012*z1+.004)).astype(np.float32)*np.float32(np.exp(-(dx*dx+dy*dy)/9)); tn+=o[y,x]*g[:,None]; td+=g
        sn[r]=tn; sd[r]=td
    dirty=dd[yy,xx]; f=sd>1e-5; o[yy[f],xx[f]]=sn[f]/sd[f,None]; g=~f&(dirty>1e-7); o[yy[g],xx[g]]=dn[yy[g],xx[g]]/dirty[g,None]
    miss=np.zeros((h,w),np.uint8); g=~f&~(dirty>1e-7); miss[yy[g],xx[g]]=1
    s=cv2.resize(np.clip(o,0,255),(W,H),interpolation=cv2.INTER_AREA); m=cv2.resize(miss,(W,H),interpolation=cv2.INTER_AREA)
    s=np.clip(s+.35*(s-cv2.GaussianBlur(s,(0,0),1)),0,255).astype(np.uint8)
    return cv2.inpaint(s,(cv2.dilate(m,np.ones((3,3)))>0).astype(np.uint8),4,cv2.INPAINT_TELEA) if m.any() else s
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
