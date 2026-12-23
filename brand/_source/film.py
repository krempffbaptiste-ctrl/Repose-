"""RIPOSE STORE : images et vidéos du site. Réutilise la scène de store3d.py.
NEW=1 ne calcule que les images clés manquantes.
Usage: python film.py OUT_DIR shot[,shot] [samples] [width] [first:last]
Chaque plan animé n'est calculé que sur ses images clés (KEYS) ; film_interp.py reconstruit les autres et encode.
"""
import sys, os, math, time
H0=os.path.dirname(os.path.abspath(__file__)); A=sys.argv[:]
OUT,SHOTS=A[1],A[2].split(","); SPP=int(A[3]) if len(A)>3 else 20; RW=int(A[4]) if len(A)>4 else 1280
RANGE=[int(v) for v in A[5].split(":")] if len(A)>5 else None
sys.argv=["store3d.py",OUT,"none",str(SPP),str(RW)]
src=open(os.path.join(H0,"store3d.py"),encoding="utf8").read(); __file__=os.path.join(H0,"store3d.py")
src=src.replace("person(8.6,6.5,bag=True)","")
# Film : lieu vide de silhouettes, vraies feuilles à la place des boules vertes
src=src.replace("def person(","def _person(").replace("def ball(","def _ball(")
src=src.replace("def area(",'''def person(*a,**k): pass
LEAF={"leaf":[],"leaf2":[]}; lr=np.random.default_rng(3)
def ball(x,y,z,r,m,*a,**k):
    if m=="moon": k["seg"]=64
    if m not in LEAF: return _ball(x,y,z,r,m,*a,**k)
    for _ in range(26):
        d=lr.normal(size=3); d/=np.linalg.norm(d); c=np.array((x,y,z))+d*r*lr.uniform(.35,1.25); u=d+lr.normal(size=3)*.55+np.array((0,0,.25)); u/=np.linalg.norm(u)
        v=np.cross(u,lr.normal(size=3)); v/=np.linalg.norm(v); w=np.cross(u,v); l=lr.uniform(.055,.1); b=l*.27
        LEAF[m].append([c,c+u*l*.35+v*b+w*b*.35,c+u*l*.75+v*b*.7+w*b*.2,c+u*l-w*b*.3,c+u*l*.75-v*b*.7+w*b*.2,c+u*l*.35-v*b+w*b*.35])
def area(''',1)
src=src.replace('mat("screen","2A5C97",.3,emit=.7)','mat("screen","12284C",.3,emit=.35)')
src=src.replace("# ---------- plafonds ----------",'''for m,q in LEAF.items():
    me=bpy.data.meshes.new(m); me.from_pydata([tuple(p) for f in q for p in f],[],[t for i in range(len(q)) for t in ((6*i,6*i+1,6*i+2,6*i+3),(6*i,6*i+3,6*i+4,6*i+5))]); add(me,m,m)
''',1)
exec(compile(src.split("CAMS={")[0],"store3d.py","exec"))
r=sc.render; r.engine="CYCLES"; cy=sc.cycles; cy.samples=SPP; cy.use_denoising=True; cy.denoiser="OPENIMAGEDENOISE"
cy.max_bounces=5; cy.diffuse_bounces=3; cy.glossy_bounces=2; cy.transparent_max_bounces=8; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.06; cy.adaptive_min_samples=4; cy.sample_clamp_indirect=3
cy.caustics_reflective=cy.caustics_refractive=False; r.use_persistent_data=True
sc.view_settings.view_transform="AgX"; sc.view_settings.look="AgX - Medium High Contrast"; sc.view_settings.exposure=.75
r.image_settings.file_format="JPEG"; r.image_settings.quality=95; r.resolution_x=RW; r.resolution_y=RW*9//16
cd=bpy.data.cameras.new("c"); cam=bpy.data.objects.new("c",cd); sc.collection.objects.link(cam); sc.camera=cam; cd.clip_start=.05; cd.sensor_width=36
so.hide_render=True
# ambiance du soir : hall en retrait, lumière chaude portée par les lunes et les lignes de LED
def mood():
    for o in LIGHTS.objects:
        d=o.data
        if o.location.y<-1: d.energy*=.10; d.color=(.55,.72,1)
        else: d.energy*=.62; d.color=(1,.84,.66)
    for k,v in (("moon",3.4),("led",11),("sign",2.6)): emit(k,v)
    for o in CEIL.objects:
        if o.data.materials[0].name=="sign": o.hide_render=True
    bg.inputs[0].default_value=lin("7FA3D6"); sc.view_settings.exposure=.55
bg.inputs[1].default_value=.10
def emit(name,v): next(n for n in M[name].node_tree.nodes if n.type=="BSDF_PRINCIPLED").inputs["Emission Strength"].default_value=v
mood()
def look(p,t,f):
    cam.location=p; cam.rotation_euler=(Vector(t)-Vector(p)).to_track_quat("-Z","Y").to_euler(); cd.lens=f
def shoot(n):
    t=time.time(); r.filepath=f"{OUT}/{n}.jpg"; bpy.ops.render.render(write_still=True); print("done",n,round(time.time()-t,1),flush=True)
def spline(K,t):
    """Catmull-Rom sur des clés (instant, position, cible, focale)."""
    i=max(0,min(len(K)-2,next((j for j in range(len(K)-1) if t<=K[j+1][0]),len(K)-2)))
    u=(t-K[i][0])/(K[i+1][0]-K[i][0]); f=lambda k:list(K[k][1])+list(K[k][2])+[K[k][3]]
    a,b,c,d=f(max(i-1,0)),f(i),f(i+1),f(min(i+2,len(K)-1))
    v=[.5*(2*q+(s-p)*u+(2*p-5*q+4*s-w)*u*u+(3*q-p-3*s+w)*u**3) for p,q,s,w in zip(a,b,c,d)]
    return v[:3],v[3:6],v[6]
ANIM={ # images, clés
 "walk":(390,[(0,(12.6,-9.0,1.75),(12.4,3,2.1),17),(.25,(11.6,-2.6,1.65),(12.0,5,1.7),18),(.36,(11.1,.3,1.62),(11.6,5.6,1.65),18),(.45,(10.7,2.0,1.6),(10.0,6.5,1.6),18),(.51,(9.4,3.0,1.58),(8.5,7.6,1.55),18),(.57,(8.4,4.1,1.55),(7.5,8.2,1.5),18),(.72,(7.7,5.9,1.52),(7.1,9.8,1.4),18),(.87,(7.0,6.9,1.5),(7,10.1,1.33),17.5),(1,(7.0,7.6,1.5),(7,10.1,1.3),17)]),
 "food":(120,[(0,(8.9,1.0,1.6),(3.4,4.9,1.25),23),(1,(7.5,1.9,1.55),(3.0,4.9,1.25),24)]),
 "mind":(120,[(0,(17.3,.8,1.6),(21.0,5.4,1.15),19),(1,(17.7,2.2,1.5),(21.4,5.2,1.15),20)]),
 "wellness":(120,[(0,(14.4,7.0,1.55),(14.5,10.6,1.25),18),(1,(14.4,8.1,1.35),(15.1,10.8,1.35),19)]),
 "rest":(120,[(0,(.9,6.3,1.55),(6.4,8.0,1.4),19),(1,(3.2,6.3,1.5),(7.6,8.6,1.35),19)]),
 "welcome":(120,[(0,(15.0,-1.0,1.6),(11.7,5.6,1.5),24),(1,(13.0,.4,1.55),(12.2,5.6,1.6),24)]),
}
if os.environ.get("SIGNS"):   # passe séparée : seules les enseignes sont blanches, très échantillonnées (voir film_signs.py)
    for m in bpy.data.materials:
        b=next((n for n in m.node_tree.nodes if n.type=="BSDF_PRINCIPLED"),None) if m.node_tree else None
        if b:
            for k,v in (("Base Color",(0,0,0,1)),("Specular IOR Level",0),("Metallic",0),("Emission Color",(1,1,1,1)),("Emission Strength",1 if m.name=="sign" else 0)):
                for l in list(b.inputs[k].links): m.node_tree.links.remove(l)
                b.inputs[k].default_value=v
    emit=lambda *a:None; LIGHTS.hide_render=True; bg.inputs[1].default_value=0; cy.max_bounces=0; cy.samples=48; cy.use_denoising=False; cy.use_adaptive_sampling=False
    sc.view_settings.view_transform="Raw"; sc.view_settings.look="None"; sc.view_settings.exposure=0; r.image_settings.color_mode="BW"
KEYS={n:sorted({round(j*(k-1)/(c-1)) for j in range(c)}) for n,(k,c) in {n:(ANIM[n][0],24 if n=="walk" else 4) for n in ANIM}.items()}
KEYS["walk"]=sorted(set(KEYS["walk"])|{(a+b)//2 for a,b in zip(KEYS["walk"],KEYS["walk"][1:]) if 95<a<270})   # la caméra tourne plus vite : clés deux fois plus serrées
E0={"moon":2.2,"led":5,"sign":2.0,"green":1.6,"screen":.7}
for s in SHOTS:
    if s in ANIM:
        n,K=ANIM[s]; a,b=RANGE or (0,n)
        for i in [k for k in KEYS[s] if a<=k<b]:
            if os.environ.get("NEW") and os.path.exists(f"{OUT}/{s}_{i:03d}.jpg"): continue
            t=i/(n-1)
            if s!="walk": t=t*t*(3-2*t)
            look(*spline(K,t)); shoot(f"{s}_{i:03d}")
    elif s=="geo":   # triangles visibles (sans le verre) pour film_interp.py
        dg=bpy.context.evaluated_depsgraph_get(); T=[]; C=[]
        for o in sc.objects:
            if o.type not in("MESH","CURVE","FONT") or not o.data.materials or o.data.materials[0].name=="glass": continue
            me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); me.calc_loop_triangles()
            v=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get("co",v); k=np.empty(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get("vertices",k)
            t=v.reshape(-1,3)[k.reshape(-1,3)]; T.append(t); b=next(n for n in o.data.materials[0].node_tree.nodes if n.type=="BSDF_PRINCIPLED").inputs["Base Color"].default_value
            C.append(np.tile(np.array(b[:3],np.float32),(len(t),1)))
        P={}
        for n,(k,K) in ANIM.items():
            m=[]
            for i in range(k):
                t=i/(k-1); t=t if n=="walk" else t*t*(3-2*t); look(*spline(K,t)); bpy.context.view_layer.update(); m.append(np.array(cam.matrix_world).ravel().tolist()+[cd.lens])
            P[n]=np.array(m)
        np.savez(f"{OUT}/geo.npz",tri=np.concatenate(T),col=np.concatenate(C),**P); print("geo",sum(map(len,T)))
    elif s in("plan","axo"):   # vues sans plafond, en plein jour
        CEIL.hide_render=LIGHTS.hide_render=True; so.hide_render=False; bg.inputs[0].default_value=lin("DCEAF6"); bg.inputs[1].default_value=.75; sc.view_settings.exposure=.25
        for k,v in E0.items(): emit(k,v)
        look((27,-17,25),(11.9,6.6,.6),35); cd.type="ORTHO"; cd.ortho_scale=34 if s=="axo" else 25.6
        if s=="plan": cam.location=(12,5.5,40); cam.rotation_euler=(0,0,0); r.resolution_y=RW//2
        shoot(s); cd.type="PERSP"; r.resolution_y=RW*9//16; CEIL.hide_render=LIGHTS.hide_render=False; so.hide_render=True
    elif s in("facade_on","facade_off"):
        look((12.0,-9.7,1.7),(12.0,2,2.2),15.5)
        if s=="facade_off":
            for o in LIGHTS.objects:
                if o.location.y<-1: o.data.energy*=1.5
                else: o.hide_render=True
            for k in E0: emit(k,1.6 if k=="green" else 0)
        shoot(s)
    elif s in("cab_day","cab_dusk","cab_night"):
        look((7.0,7.55,1.5),(7.0,10.1,1.3),17)
        k={"cab_day":(2.6,(1,.95,.88),1,.35),"cab_dusk":(.6,(1,.62,.36),1,.05),"cab_night":(.0,(1,.6,.3),.42,.012)}[s]
        for o in LIGHTS.objects:
            c=o.data; o.data["e"]=o.data.get("e",c.energy); c.energy=o.data["e"]*k[0]; c.color=k[1]
        bg.inputs[0].default_value=lin("DCEAF6" if s=="cab_day" else "35548A"); bg.inputs[1].default_value=k[3]; emit("moon",2.2*k[2]); emit("led",5*k[0]); shoot(s)
