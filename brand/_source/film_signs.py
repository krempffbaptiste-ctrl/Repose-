"""Repose les enseignes nettes sur les images de film.py (le débruitage écrase les petits textes).
SIGNS=1 python film.py DIR_SIGNES shots ... puis : python film_signs.py DIR DIR_SIGNES"""
import sys,os,glob,numpy as np,cv2
D,G=sys.argv[1:3]; os.makedirs(f"{D}/net",exist_ok=True)
for f in sorted(glob.glob(f"{G}/*.jpg")):
    n=os.path.basename(f); i=cv2.imread(f"{D}/{n}"); a=cv2.imread(f,0).astype(np.float32)/255
    if i is None: continue
    a[a<.02]=0; c=np.median(i[a>.97],0) if (a>.97).sum()>40 else np.array([246,249,250.])
    q,l,st,_=cv2.connectedComponentsWithStats((a>0).astype(np.uint8)); e=cv2.distanceTransform((a>0).astype(np.uint8),cv2.DIST_L2,5)
    for k in range(1,q):   # les grandes formes (lunes) sont déjà nettes : on n'y touche pas
        x,y,w,h=st[k,:4]; z=l[y:y+h,x:x+w]==k
        if e[y:y+h,x:x+w][z].max()>9*i.shape[1]/1920: a[y:y+h,x:x+w][z]=0
    if (a>0).any():
        m=cv2.dilate((a>0).astype(np.uint8),np.ones((9,9)))
        m[(a==0)&(i[...,2].astype(int)-i[...,0]>14)]=0   # bois et murs chauds voisins : gardés
        i=cv2.inpaint(i,m,3,cv2.INPAINT_TELEA); w=(a**.75)[...,None]; i=(i*(1-w)+c*w).round().astype(np.uint8)
    cv2.imwrite(f"{D}/net/{n}",i,[cv2.IMWRITE_JPEG_QUALITY,96])
