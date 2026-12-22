"""RIPOSE STORE — maquette paramétrique (24 m x 11 m = 264 m²). Blender/bpy 5.
Usage: python store3d.py OUT_DIR cam1,cam2 [samples] [width]   |   python store3d.py OUT_DIR glb
"""
import bpy, sys, math, random, os
import numpy as np
from mathutils import Vector
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=sys.argv[1]; WHAT=sys.argv[2].split(",")
SPP=int(sys.argv[3]) if len(sys.argv)>3 else 48; RW=int(sys.argv[4]) if len(sys.argv)>4 else 1920
random.seed(7); rng=np.random.default_rng(7)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def col(n):
    c=bpy.data.collections.new(n); sc.collection.children.link(c); return c
MAIN,CEIL,LIGHTS,HALL=col("store"),col("ceiling"),col("lights"),col("hall")
def lin(h):
    r=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in r)+(1,)
# ---------- wood texture ----------
def wood(name,base,vert=False,planks=5):
    n=1024; y,x=np.mgrid[0:n,0:n]/n
    img=np.zeros((n,n,3)); p=np.floor(y*planks).astype(int); f=y*planks-p
    jit=rng.uniform(-.07,.07,planks); ph=rng.uniform(0,9,planks)
    g=np.zeros((n,n))
    for fx,fy,a in ((1,40,.35),(2,90,.25),(3,190,.2),(1,14,.3)):
        g+=a*np.sin(2*np.pi*(fy*y+.35*np.sin(2*np.pi*(fx*x)+ph[p])+ph[p]))
    noise=rng.normal(0,1,(n,16)); k=np.repeat(noise,64,1); 
    v=1+jit[p]+.045*g+.012*k
    v=np.where((f<.012)|(f>.988),v*.72,v)
    b=np.array([int(base[i:i+2],16)/255 for i in (0,2,4)])
    img=np.clip(b*v[...,None],0,1)
    if vert: img=img.transpose(1,0,2)
    im=bpy.data.images.new(name,n,n); a=np.ones((n,n,4),dtype=np.float32); a[...,:3]=img
    im.pixels.foreach_set(a.ravel()); im.update(); im.pack(); return im
M={}
def mat(n,h="FFFFFF",rough=.6,metal=0,emit=0,alpha=1,trans=0,img=None):
    m=bpy.data.materials.new(n); m.use_nodes=True; nt=m.node_tree; b=next(x for x in nt.nodes if x.type=="BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value=lin(h); b.inputs["Roughness"].default_value=rough; b.inputs["Metallic"].default_value=metal
    if emit: b.inputs["Emission Color"].default_value=lin(h); b.inputs["Emission Strength"].default_value=emit
    if alpha<1: b.inputs["Alpha"].default_value=alpha
    if img:
        t=nt.nodes.new("ShaderNodeTexImage"); t.image=img; nt.links.new(t.outputs["Color"],b.inputs["Base Color"])
    M[n]=m; return m
oak=wood("oak","C99F6E"); oakv=wood("oakv","C99F6E",True); fl=wood("floor","D6B78F",planks=6)
mat("oak",img=oak,rough=.5); mat("oakv",img=oakv,rough=.5); mat("floor",img=fl,rough=.42)
mat("navy","12284C",.5); mat("navyf","1B3763",.9); mat("sky","BFDDF2",.6); mat("skyf","A9D0EC",.95); mat("white","F6F8FA",.6)
mat("stone","E6EAEE",.28); mat("hallf","CBD3DB",.18); mat("grey","9AA7B5",.5); mat("metal","C5CCD4",.25,1); mat("linen","FFFFFF",.95)
mat("glass","EAF5FC",.02,alpha=.13); mat("frost","EAF5FC",.6,alpha=.55); mat("moon","FFF1D6",.5,emit=2.2); mat("led","FFE2B5",.5,emit=5); mat("sign","FFFFFF",.5,emit=2.0)
mat("green","1E9E56",.5,emit=1.6); mat("leaf","4C7D55",.8); mat("leaf2","6B9A66",.8); mat("pot","E9EEF2",.6); mat("dark","22303F",.4); mat("screen","2A5C97",.3,emit=.7)
mat("fig","FBFCFD",.8); mat("bread","C98A45",.7); mat("berry","B4483E",.6); mat("book1","2A5C97",.8); mat("book2","E9EEF2",.8); mat("book3","D6B78F",.8); mat("book4","7FA9CC",.8); mat("mirror","E8EEF3",.03,1)
def add(me,n,m,c=None):
    o=bpy.data.objects.new(n,me); (c or MAIN).objects.link(o); o.data.materials.append(M[m]); return o
def uv(me,s=1.4):
    l=me.uv_layers.new(name="UVMap")
    for p in me.polygons:
        a=max(range(3),key=lambda i:abs(p.normal[i]))
        for li in p.loop_indices:
            v=me.vertices[me.loops[li].vertex_index].co
            q=[(v.y,v.z),(v.x,v.z),(v.x,v.y)][a]; l.data[li].uv=(q[0]/s,q[1]/s)
def box(x0,y0,z0,x1,y1,z1,m,c=None,n="b",bev=0):
    v=[(x,y,z) for z in (z0,z1) for x,y in ((x0,y0),(x1,y0),(x1,y1),(x0,y1))]
    f=[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    me=bpy.data.meshes.new(n); me.from_pydata(v,[],f); me.update(); uv(me); o=add(me,n,m,c)
    if bev:
        b=o.modifiers.new("b","BEVEL"); b.width=bev; b.segments=4; b.limit_method="NONE"
        for p in me.polygons: p.use_smooth=True
    return o
def cyl(x,y,z0,z1,r,m,r2=None,seg=40,c=None,rot=None,n="c"):
    r2=r if r2 is None else r2; v=[];f=[]
    for k,(z,q) in enumerate(((z0,r),(z1,r2))):
        v+=[(x+q*math.cos(2*math.pi*i/seg),y+q*math.sin(2*math.pi*i/seg),z) for i in range(seg)]
    f=[(i,(i+1)%seg,seg+(i+1)%seg,seg+i) for i in range(seg)]+[tuple(range(seg))[::-1],tuple(range(seg,2*seg))]
    me=bpy.data.meshes.new(n); me.from_pydata(v,[],f); me.update()
    for p in me.polygons[:seg]: p.use_smooth=True
    uv(me); return add(me,n,m,c)
def ball(x,y,z,r,m,sz=1,c=None,seg=20):
    v=[];f=[];h=seg//2
    for j in range(h+1):
        t=math.pi*j/h
        for i in range(seg): v.append((x+r*math.sin(t)*math.cos(2*math.pi*i/seg),y+r*math.sin(t)*math.sin(2*math.pi*i/seg),z+sz*r*math.cos(t)))
    for j in range(h):
        for i in range(seg): f.append((j*seg+i,(j+1)*seg+i,(j+1)*seg+(i+1)%seg,j*seg+(i+1)%seg))
    me=bpy.data.meshes.new("s"); me.from_pydata(v,[],f); me.update()
    for p in me.polygons: p.use_smooth=True
    return add(me,"s",m,c)
def disc(x,y,z,r,m,th=.03,seg=72):  # vertical disc facing -y
    v=[(x+r*math.cos(2*math.pi*i/seg),y+d,z+r*math.sin(2*math.pi*i/seg)) for d in (0,th) for i in range(seg)]
    f=[tuple(range(seg)),tuple(range(seg,2*seg))[::-1]]+[(i,seg+i,seg+(i+1)%seg,(i+1)%seg) for i in range(seg)]
    me=bpy.data.meshes.new("d"); me.from_pydata(v,[],f); me.update(); return add(me,"d",m)
FT={"fraunces-500":"fraunces-500.ttf","inter-600":"Inter-SemiBold.otf","inter-400":"Inter-Regular.otf"}
def text(s,x,y,z,size,m="sign",font="fraunces-500",rot=(90,0,0),al="CENTER",ex=.012,sp=1,c=None):
    cu=bpy.data.curves.new(s,"FONT"); cu.body=s; cu.font=bpy.data.fonts.load(f"{HERE}/fonts/{FT[font]}",check_existing=True)
    cu.size=size; cu.align_x=al; cu.extrude=min(ex,size*.012); cu.space_character=sp; cu.resolution_u=4
    o=bpy.data.objects.new("t",cu); (c or MAIN).objects.link(o); o.location=(x,y,z); o.rotation_euler=[math.radians(a) for a in rot]; cu.materials.append(M[m]); return o
def archwall(x0,x1,y,th,h,holes,m,c=None):
    """mur percé d'arches : holes=[(cx,largeur,hauteur)]"""
    cu=bpy.data.curves.new("arch","CURVE"); cu.dimensions="2D"; cu.fill_mode="BOTH"; cu.extrude=th/2
    def sp(pts):
        s=cu.splines.new("POLY"); s.points.add(len(pts)-1); s.use_cyclic_u=True
        for p,q in zip(s.points,pts): p.co=(*q,0,1)
    # contour qui descend dans les ouvertures (arches ouvertes au sol)
    out=[(x0,0)]
    for cx,w,ht in sorted(holes):
        r=w/2; out+=[(cx-r,0)]+[(cx-r*math.cos(math.pi*i/28),ht-r+r*math.sin(math.pi*i/28)) for i in range(29)]+[(cx+r,0)]
    out+=[(x1,0),(x1,h),(x0,h)]; sp(out)
    o=bpy.data.objects.new("arch",cu); (c or MAIN).objects.link(o); o.location=(0,y,0); o.rotation_euler=(math.pi/2,0,0); cu.materials.append(M[m]); return o
def area(x,y,z,sx,sy,e,color=(1,.9,.78),rot=(0,0,0)):
    l=bpy.data.lights.new("a","AREA"); l.shape="RECTANGLE"; l.size=sx; l.size_y=sy; l.energy=e; l.color=color
    o=bpy.data.objects.new("a",l); LIGHTS.objects.link(o); o.location=(x,y,z); o.rotation_euler=[math.radians(a) for a in rot]; o.visible_camera=False
def person(x,y,m="fig",h=1.7,bag=False,sit=False):
    b=-.42 if sit else 0
    cyl(x-.085,y,0 if not sit else .02,.86*h/1.7+b,.055,m,.085,16); cyl(x+.085,y,0 if not sit else .02,.86*h/1.7+b,.055,m,.085,16)
    k=h/1.7; cyl(x,y,.82*k+b,1.36*k+b,.135,m,.18,28); ball(x,y,.84*k+b,.14,m,.7); ball(x,y,1.36*k+b,.18,m,.5); cyl(x,y,1.4*k+b,1.5*k+b,.05,m,seg=14); ball(x,y,1.59*k+b,.1,m,1.25)
    for q in (-1,1): cyl(x+q*.215,y,.8*k+b,1.36*k+b,.036,m,.048,12); ball(x+q*.205,y,1.36*k+b,.055,m)
    if bag: box(x+.32,y-.12,.06,x+.68,y+.12,.66,"navy",bev=.04); box(x+.42,y-.01,.66,x+.58,y+.01,1.0,"metal")
def plant(x,y,s=1,z=0):
    cyl(x,y,z,z+.42*s,.17*s,"pot",.22*s)
    for i in range(34):
        a=rng.uniform(0,6.28); r=rng.uniform(0,.3)*s; ball(x+r*math.cos(a),y+r*math.sin(a),z+(.55+rng.uniform(0,.75))*s,rng.uniform(.07,.14)*s,"leaf" if i%2 else "leaf2",.7,seg=8)
def lamp(x,y,z,r=.2):
    cyl(x,y,z,3.2,.008,"dark",seg=8,c=CEIL); ball(x,y,z,r,"moon")
def chair(x,y,m="navyf",a=0):
    cyl(x,y,.40,.47,.22,m); cyl(x,y,.0,.40,.03,"oak",seg=10); cyl(x,y,0,.02,.18,"oak")
    dx,dy=math.cos(a),math.sin(a); 
    for k in range(-5,6):
        t=a+k*.16; cyl(x+.21*math.cos(t),y+.21*math.sin(t),.47,.80,.03,m,seg=8)
def armchair(x,y,m="skyf",a=0):
    cyl(x,y,.12,.42,.42,m); cyl(x,y,.0,.12,.28,"oak")
    for k in range(-9,10):
        t=a+k*.14; cyl(x+.42*math.cos(t),y+.42*math.sin(t),.12,.82-.012*abs(k),.085,m,seg=12)

H=3.2
# ---------- sols ----------
box(-9,-9,-.12,33,0,-.0,"hallf",HALL); box(-9,0,-.12,0,12.5,0,"hallf",HALL); box(24,0,-.12,33,12.5,0,"hallf",HALL)
box(0,0,-.12,16,6,0.004,"stone"); box(16,0,-.12,24,6,.004,"floor"); box(0,6,-.12,24,11,.004,"floor")
# ligne d'horizon lumineuse au sol
box(12.44,-.0,.004,12.5,4.0,.009,"led"); box(.4,6.76,.004,23.6,6.82,.009,"led"); 
# ---------- enveloppe ----------
box(0,11,0,24,11.15,H,"white"); 
for x in (-.15,24):   # pignons + issues sur galerie
    box(x,0,0,x+.15,6.15,H,"white"); box(x,7.45,0,x+.15,11.15,H,"white"); box(x,6.15,2.3,x+.15,7.45,H,"white")
    gx=x+.17 if x<0 else x-.02
    box(x+.05,6.17,0,x+.1,7.43,2.28,"glass"); box(gx-.01,6.5,2.42,gx+.03,7.1,2.66,"green")
# bandeau de façade
box(-.15,-.2,H,24.15,.12,4.15,"navy",n="fascia"); box(-.15,-.21,H-.03,24.15,.1,H,"oak"); 
text("RIPOSE",12.75,-.22,3.44,.62,sp=1.25); disc(10.62,-.22,3.66,.27,"sign"); disc(10.70,-.245,3.72,.225,"navy"); box(10.33,-.25,3.44,10.91,-.2,3.475,"oak")
text("STORE",15.05,-.22,3.45,.2,font="inter-600",sp=1.4)
for s,f,x in (("Café et repas","FOOD",4.5),("Lecture et calme","MIND",20)):
    text(s,x,-.22,3.62,.24,font="inter-600",sp=1.05); text(f,x,-.22,3.36,.15,font="inter-400",sp=1.4)
# montants bois
for x in (0,9,16,24): box(x-.09,-.1,0,x+.09,.1,H,"oakv")
# MIND : façade vitrée + lames
box(16.1,-.02,0,23.9,.02,H,"glass"); 
for i in range(14): box(18.2+i*.42,-.1,0,18.25+i*.42,.1,H,"oakv")
# FOOD : jardinière basse, ouverte
for a,b in ((.1,2.6),(5.2,8.9)):
    box(a,-.12,0,b,.22,.72,"oakv")
    for i in range(int((b-a)*16)): ball(rng.uniform(a+.1,b-.1),rng.uniform(-.05,.16),.8+rng.uniform(0,.2),rng.uniform(.07,.13),"leaf" if i%2 else "leaf2",.8,seg=8)
# ---------- cloisons ----------
box(0,5.94,0,7.4,6.06,H,"white"); box(7.4,5.94,2.6,9,6.06,H,"white")
box(16,.12,0,16.12,6,H,"white"); box(16,5.94,0,16.6,6.06,H,"white"); box(17.8,5.94,0,24,6.06,H,"white"); box(16.6,5.94,2.3,17.8,6.06,H,"white"); box(16.62,5.98,0,17.78,6.02,2.28,"glass")
# WELCOME : mur lune
box(10.6,5.55,0,14.4,5.75,H,"navy"); disc(12.5,5.50,1.85,.80,"moon",.04); box(10.95,5.46,1.02,14.05,5.55,1.10,"oak"); 
text("Bienvenue",12.5,5.53,2.80,.2,font="fraunces-500")
# banque d'accueil (partie haute 1,05 / partie PMR 0,78)
box(11.0,4.15,0,12.9,4.85,1.02,"oakv"); box(10.95,4.08,1.02,12.95,4.9,1.07,"white"); box(12.9,4.15,0,13.0,4.85,.78,"oakv"); box(12.95,4.08,.74,14.05,4.9,.79,"white"); box(13.9,4.2,0,14.0,4.85,.74,"oakv")
for i in range(32): box(11.02+i*.059,4.12,.06,11.045+i*.059,4.16,.98,"oakv")
box(11.0,4.125,.02,12.9,4.14,.05,"led")
box(11.7,4.5,1.07,12.1,4.53,1.36,"dark"); person(11.55,5.1,"navyf"); 
# totem d'orientation
box(9.75,1.3,0,10.25,1.42,2.1,"navy",bev=.02); 
for i,(s) in enumerate(("Repos","Café","Détente","Lecture")):
    text(s,9.84,1.29,1.35-.2*i,.105,font="inter-600",al="LEFT",ex=.004); 
disc(10,1.29,1.78,.14,"sign",.01); disc(10.04,1.283,1.81,.115,"navy",.01)
# casiers
for r in range(4):
    for k in range(6):
        box(15.45,1.15+k*.62,.12+r*.55,15.98,1.74+k*.62,.64+r*.55,"sky" if (r+k)%3 else "navy",bev=.012); box(15.43,1.62+k*.62,.36+r*.55,15.45,1.68+k*.62,.42+r*.55,"metal")
box(15.42,1.1,0,16,4.92,.12,"oak"); box(15.42,1.1,2.32,16,4.92,2.4,"oak")
# banc rond
cyl(10.3,3.1,.0,.36,.38,"oak"); cyl(10.3,3.1,.36,.46,.45,"skyf"); plant(9.45,5.2,1.25); plant(15.2,5.45,1.2)
person(12.0,3.3,bag=True); person(14.2,1.6,h=1.62); person(13.4,3.4,h=1.75)
# ---------- FOOD ----------
box(.9,3.75,0,6.3,4.45,1.0,"oakv"); box(.85,3.68,1.0,6.35,4.5,1.05,"white"); box(.9,3.735,.02,6.3,3.75,.05,"led")
for i in range(90): box(.92+i*.0596,3.72,.06,.945+i*.0596,3.76,.96,"oakv")
box(3.6,3.78,1.05,5.9,4.3,1.42,"glass"); box(3.6,3.78,1.42,5.9,4.3,1.44,"oak")
for i in range(12): ball(3.78+i*.18,3.98,1.11,.062,"bread" if i%3 else "berry",.75,seg=12); 
for i in range(10): ball(3.85+i*.2,4.16,1.11,.06,"bread",.8,seg=12)
box(1.3,3.95,1.05,2.05,4.4,1.45,"metal",bev=.03); cyl(1.5,4.05,1.45,1.62,.05,"white"); cyl(1.7,4.05,1.45,1.58,.05,"white")
for z in (1.35,1.85,2.35):
    box(.6,5.62,z,6.6,5.94,z+.04,"oak"); box(.6,5.9,z-.02,6.6,5.93,z,"led")
    for i in range(26):
        x=.75+i*.225
        if rng.random()<.82: cyl(x,5.78,z+.04,z+.04+rng.uniform(.1,.26),.05,["white","sky","navy","pot","oak"][rng.integers(5)],seg=14)
box(.6,5.4,0,6.6,5.94,.9,"navy"); box(.55,5.35,.9,6.65,5.94,.94,"white")
box(1.2,5.35,2.62,3.6,5.40,3.08,"screen"); box(3.8,5.35,2.62,6.2,5.40,3.08,"screen"); text("Café · Thé · Infusions",2.4,5.34,2.8,.15,font="inter-400",ex=.002); text("Salades · Soupes · Fruits",5.0,5.34,2.8,.15,font="inter-400",ex=.002)
person(2.8,4.9,"navyf"); person(2.4,3.2,h=1.72); person(4.6,3.1,h=1.65,bag=True)
for x,y in ((1.5,1.5),(3.7,1.35),(6.0,1.6)):
    cyl(x,y,.71,.75,.42,"white"); cyl(x,y,0,.71,.035,"dark",seg=12); cyl(x,y,0,.02,.24,"dark"); chair(x-.68,y,"navyf",math.pi); chair(x+.68,y,"skyf",0); cyl(x+.1,y+.1,.75,.83,.04,"white",seg=14)
box(7.2,2.0,.98,7.85,5.0,1.04,"oak"); box(7.3,2.2,0,7.75,2.3,.98,"dark"); box(7.3,4.7,0,7.75,4.8,.98,"dark")
for y in (2.4,3.1,3.8,4.5): cyl(8.25,y,.68,.74,.18,"oak"); cyl(8.25,y,0,.68,.025,"dark",seg=10); cyl(8.25,y,0,.02,.17,"dark")
for x in (1.6,2.8,4.0,5.2): lamp(x,4.05,2.35,.14)
lamp(7.5,2.8,2.2,.17); lamp(7.5,4.2,2.2,.17)
# ---------- MIND ----------
for z in (.05,.5,.95,1.4,1.85,2.3,2.72): box(18.2,5.58,z,23.9,5.94,z+.035,"oak")
for i in range(8): box(18.2+i*.808,5.58,0,18.235+i*.808,5.94,2.75,"oak")
box(18.2,5.91,.05,23.9,5.94,2.75,"navy")
for z in (.085,.535,.985,1.435,1.885,2.335):
    x=18.27
    while x<23.8:
        if rng.random()<.72:
            w=rng.uniform(.025,.055); h=rng.uniform(.2,.33); box(x,5.64,z,x+w,5.86,z+h,f"book{rng.integers(1,5)}"); x+=w+.002
        else: x+=rng.uniform(.15,.4)
cyl(20,2.7,.004,.02,1.75,"skyf",seg=72); armchair(19.2,3.0,"navyf",math.pi*.95); armchair(20.8,3.1,"skyf",.1); armchair(20.0,1.7,"skyf",-math.pi/2); cyl(20,2.75,.38,.41,.34,"oak"); cyl(20,2.75,0,.38,.03,"dark",seg=10)
person(20.8,3.05,"fig",sit=True)
cyl(18.4,3.9,0,1.55,.012,"dark",seg=8); ball(18.4,3.9,1.62,.17,"moon")
# alcôves acoustiques
for y in (.5,2.2,3.9):
    box(22.7,y,0,23.98,y+.09,2.2,"navyf",bev=.03); box(22.7,y+1.5,0,23.98,y+1.59,2.2,"navyf",bev=.03); box(22.7,y,2.2,23.98,y+1.59,2.29,"navyf",bev=.03); box(23.9,y+.09,0,23.98,y+1.5,2.2,"navyf")
    box(23.35,y+.12,.72,23.9,y+1.47,.76,"oak"); cyl(23.0,y+.8,.42,.48,.2,"skyf"); cyl(23.0,y+.8,0,.42,.03,"dark",seg=10); box(23.86,y+.3,1.5,23.89,y+1.3,1.53,"led")
plant(16.6,.7,1.2); plant(17.0,5.2,.9)
# ---------- REST ----------
cab=[(0,2),(2,2),(4,2),(6,2),(8,2),(10,3)]
archwall(0,13,7.66,.12,H,[(x+w/2,1.0 if w==2 else 1.15,2.25) for x,w in cab],"sky")
for i,(x,w) in enumerate(cab):
    if x: box(x-.06,7.72,0,x+.06,10.2,H,"white")
    cx=x+w/2; box(x+.06,10.2,0,x+w-.06,10.26,H,"navy")
    box(x+.06,9.24 if w==2 else 9.2,0,x+w-.06,10.2,.28,"oak",n="lit"); box(x+.1,9.28,.28,x+w-.1,10.17,.50,"linen",bev=.06); box(x+.12,9.4,.5,x+.55,10.08,.62,"linen",bev=.06); box(x+w*.45,9.26,.46,x+w-.09,10.18,.55,"skyf",bev=.04)
    disc(cx,10.17,1.75,.36,"moon",.03); box(cx-.62,10.14,1.32,cx+.62,10.2,1.36,"oak"); box(x+.06,10.12,.52,x+w-.06,10.2,1.0,"navyf",bev=.02)
    box(x+w-.42,7.95,.72,x+w-.07,8.75,.76,"oak"); box(x+w-.075,8.0,1.0,x+w-.065,8.7,1.9,"mirror"); cyl(x+w-.35,8.3,.40,.46,.17,"skyf") ; cyl(x+w-.35,8.3,0,.4,.025,"dark",seg=8)
    rr=.5 if w==2 else .575
    text(str(i+1),cx-rr-.2,7.58,1.5,.2,"navy",ex=.004); disc(cx-rr-.2,7.585,1.95,.045,"green" if i not in (1,4) else "moon",.01)
    if i not in (0,2,3): box(cx-rr+(.0 if i in (1,4) else .72),7.74,0,cx+rr+(.0 if i in (1,4) else .72),7.79,2.26,"oakv")
text("Repos",9.0,7.585,2.66,.24,"navy",font="inter-600",sp=1.05); text("REST",9.0,7.585,2.46,.12,"navy",font="inter-400",sp=1.4)
box(12.94,7.6,0,13.06,11,H,"white")
person(8.6,6.5,bag=True)
# ---------- WELLNESS ----------
archwall(13.06,17.5,7.66,.12,H,[(14.4,1.4,2.4)],"navy"); text("Détente",16.3,7.585,2.66,.24,font="inter-600",sp=1.05); text("WELLNESS",16.3,7.585,2.46,.12,font="inter-400",sp=1.4)
box(13.06,10.9,0,17.5,11,H,"oakv")
for i in range(230): 
    x=rng.uniform(15.5,17.35); z=rng.uniform(.5,2.7); ball(x,10.85,z,rng.uniform(.07,.15),"leaf" if i%2 else "leaf2",.8,seg=8)
disc(14.35,10.86,1.7,.55,"moon",.03)
for x in (13.7,15.3):
    pts=[(8.9,.30),(9.5,.42),(10.0,.40),(10.45,.86)]
    for (ya,za),(yb,zb) in zip(pts,pts[1:]):
        n=10
        for k in range(n):
            t=k/n; y=ya+(yb-ya)*t; z=za+(zb-za)*t; box(x-.33,y,z,x+.33,y+(yb-ya)/n+.03,z+.12,"skyf")
    box(x-.28,9.2,0,x+.28,10.0,.3,"oak"); box(x-.22,10.32,.95,x+.22,10.42,1.1,"linen",bev=.03)
cyl(14.5,9.9,0,.42,.18,"oak"); cyl(14.5,9.9,.42,.52,.04,"sky"); box(17.0,8.0,0,17.44,9.6,.85,"oakv"); 
for i in range(5): box(17.05,8.1+i*.28,.85,17.4,8.33+i*.28,1.05,"linen",bev=.03)
# ---------- SANITAIRES / ÉQUIPE ----------
box(17.44,7.6,0,17.56,11,H,"white"); box(19.64,7.6,0,19.76,11,H,"white")
archwall(17.5,24,7.66,.12,H,[(18.5,.95,2.2),(20.7,.95,2.2)],"white"); box(18.02,7.72,0,18.98,7.77,2.2,"oakv"); text("Sanitaires",19.1,7.585,1.9,.12,"navy",font="inter-600",al="LEFT",ex=.004); text("Équipe",21.35,7.585,1.9,.12,"navy",font="inter-600",al="LEFT",ex=.004)
box(17.9,10.2,0,18.3,10.9,.46,"white",bev=.08); box(19.05,8.6,.7,19.6,9.2,.82,"white",bev=.03); box(17.6,9.6,.75,17.66,10.8,.79,"metal")
box(22.0,8.7,.70,23.4,9.6,.75,"oak"); cyl(22.7,9.15,0,.7,.05,"dark"); 
for a,b in ((21.8,9.15),(23.6,9.15),(22.7,8.4),(22.7,9.9)): chair(a,b,"skyf" if a<23 else "navyf",math.atan2(b-9.15,a-22.7))
box(19.9,10.35,0,22.4,10.95,.9,"white"); box(19.88,10.3,.9,22.45,10.95,.94,"oak")
for i in range(5): box(22.6+i*.27,10.45,0,22.85+i*.27,10.95,1.9,"sky")
person(21.3,10.05,"navyf")
# ---------- plafonds ----------
box(0,.12,H,24,11,H+.08,"white",CEIL)
for i in range(46): box(9.12+i*.15,.3,H-.14,9.17+i*.15,5.5,H-.02,"oak",CEIL)
for i in range(22): box(16.5,.4+i*.24,H-.12,23.9,.45+i*.24,H-.02,"oak",CEIL)
box(-9,.13,4.15,33,.3,6.4,"white",CEIL); box(-9,-9.9,6.4,33,.3,6.5,"white",CEIL)
for i in range(9): box(-6+i*4.2,-7.5,6.36,-4+i*4.2,-1.2,6.4,"sign",CEIL)
for i in range(7): cyl(1.2+i*3.6,6.8,H-.02,H+.0,.12,"moon",c=CEIL)
# hall : passants
for p in ((3,-3.2,1.7,True),(8.0,-2.3,1.62,False),(17.5,-3.4,1.78,True),(21.5,-2.2,1.6,True)): person(p[0],p[1],h=p[2],bag=p[3])
# ---------- lumière ----------
for x,y,sx,sy,e in ((3.6,2.4,6,3,95),(12.5,2.4,5,3.4,120),(20,2.6,6,3.6,85),(6,6.8,11,.8,42),(18,6.8,11,.8,42),(15.2,9.2,3,2.4,24),(21.9,9.3,3,2.6,40),(18.6,9.3,1.4,2.4,18)): area(x,y,H-.2,sx,sy,e)
for x,w in cab: area(x+w/2,8.8,H-.2,1.2,1.6,13,(1,.84,.66))
area(3.6,5.0,3.0,5,.4,30); area(12.5,-4.5,6.5,26,5,620,(.86,.93,1)); area(12.5,-9,3,26,3,150,(.86,.93,1),(75,0,0))
sl=bpy.data.lights.new("sun","SUN"); sl.energy=2.6; sl.angle=.12; sl.color=(1,.95,.88); so=bpy.data.objects.new("sun",sl); sc.collection.objects.link(so); so.rotation_euler=(math.radians(38),math.radians(-24),0)
w=bpy.data.worlds.new("w"); sc.world=w; w.use_nodes=True; bg=next(n for n in w.node_tree.nodes if n.type=="BACKGROUND"); bg.inputs[0].default_value=lin("DCEAF6"); bg.inputs[1].default_value=.35

if WHAT==["glb"]:
    for o in list(CEIL.objects): bpy.data.objects.remove(o)
    for o in list(LIGHTS.objects): bpy.data.objects.remove(o)
    dg=bpy.context.evaluated_depsgraph_get(); by={}
    for o in list(sc.objects):
        if o.type not in("MESH","CURVE","FONT"): continue
        ev=o.evaluated_get(dg); me=bpy.data.meshes.new_from_object(ev); me.transform(o.matrix_world)
        if not me.materials: continue
        by.setdefault(me.materials[0].name,[]).append(me)
    import bmesh
    for o in list(sc.objects): bpy.data.objects.remove(o)
    for n,ms in by.items():
        bm=bmesh.new()
        for me in ms:
            for p in me.polygons: p.material_index=0
            bm.from_mesh(me)
        me=bpy.data.meshes.new(n); bm.to_mesh(me); me.materials.append(M[n]); sc.collection.objects.link(bpy.data.objects.new(n,me))
    for i in bpy.data.images:
        if i.size[0]>512: i.scale(512,512)
    bpy.ops.export_scene.gltf(filepath=f"{OUT}/store.glb",export_format="GLB",export_image_format="JPEG",export_draco_mesh_compression_enable=False); print("GLB ok"); sys.exit()

CAMS={ # pos, cible, focale, ortho, plafond, ratio
 "facade":((12.0,-9.7,1.7),(12.0,2,2.2),15.5,0,1,16/9),
 "axo":((27,-17,25),(12.6,4.6,.2),35,29,0,16/9),
 "welcome":((14.6,-1.0,1.6),(11.6,5.6,1.45),24,0,1,16/9),
 "food":((8.6,.5,1.65),(3.0,4.9,1.3),22,0,1,16/9),
 "mind":((17.5,.7,1.62),(21.3,5.4,1.1),19,0,1,16/9),
 "rest":((5.0,6.2,1.45),(5.0,10,1.22),24,0,1,16/9),
 "gallery":((.5,6.35,1.6),(9.5,7.5,1.35),20,0,1,16/9),
 "wellness":((14.4,7.0,1.5),(14.75,10.6,1.2),18,0,1,16/9),
 "plan":((12,5.5,40),(12,5.5,0),35,25.6,0,2.0),
}
sc.render.engine="CYCLES"; cy=sc.cycles; cy.samples=SPP; cy.use_denoising=True; cy.denoiser="OPENIMAGEDENOISE"; cy.max_bounces=6; cy.transparent_max_bounces=8; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.03; cy.sample_clamp_indirect=4
sc.render.use_persistent_data=True; sc.view_settings.view_transform="AgX"; sc.view_settings.look="AgX - Medium High Contrast"
cd=bpy.data.cameras.new("c"); cam=bpy.data.objects.new("c",cd); sc.collection.objects.link(cam); sc.camera=cam
for n in WHAT:
    pos,tgt,fl_,ortho,ce,ra=CAMS[n]; cam.location=pos; d=Vector(tgt)-Vector(pos)
    cam.rotation_euler=(0,0,0) if n=="plan" else d.to_track_quat("-Z","Y").to_euler()
    cd.type="ORTHO" if ortho else "PERSP"; cd.lens=fl_; cd.ortho_scale=ortho or 10; cd.clip_start=.05; cd.sensor_width=36
    CEIL.hide_render=not ce; so.hide_render=bool(ce); LIGHTS.hide_render=not ce; bg.inputs[1].default_value=.35 if ce else .75; sc.view_settings.exposure=.75 if ce else .25
    sc.render.resolution_x=RW; sc.render.resolution_y=round(RW/ra); sc.render.filepath=f"{OUT}/{n}.png"; bpy.ops.render.render(write_still=True); print("done",n,flush=True)
