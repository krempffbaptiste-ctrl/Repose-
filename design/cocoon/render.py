import bpy, math, sys, random
from mathutils import Vector
args = sys.argv[sys.argv.index("--")+1:]
model, view, out, W, H, spp = args[0], args[1], args[2], int(args[3]), int(args[4]), int(args[5])
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
col = sc.collection

def hexc(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c)+(1,)
def mat(name, color, rough=.5, metal=0, emit=None, es=0, fabric=False, trans=0, alpha=1, wood=False):
    m=bpy.data.materials.new(name); m.use_nodes=True
    nt=m.node_tree; b=nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value=hexc(color); b.inputs["Roughness"].default_value=rough; b.inputs["Metallic"].default_value=metal
    if emit: b.inputs["Emission Color"].default_value=hexc(emit); b.inputs["Emission Strength"].default_value=es
    if trans: b.inputs["Transmission Weight"].default_value=trans
    if fabric:
        b.inputs["Sheen Weight"].default_value=.35; b.inputs["Sheen Roughness"].default_value=.5
        tc=nt.nodes.new("ShaderNodeTexCoord"); n=nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value=260; n.inputs["Detail"].default_value=3
        bp=nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value=.22; bp.inputs["Distance"].default_value=.004
        nt.links.new(tc.outputs["Object"],n.inputs["Vector"]); nt.links.new(n.outputs[0],bp.inputs["Height"]); nt.links.new(bp.outputs[0],b.inputs["Normal"])
        mr=nt.nodes.new("ShaderNodeMix"); mr.data_type='RGBA'; c=hexc(color)
        mr.inputs[6].default_value=tuple(x*.82 for x in c[:3])+(1,); mr.inputs[7].default_value=tuple(min(1,x*1.12) for x in c[:3])+(1,)
        nt.links.new(n.outputs[0],mr.inputs[0]); nt.links.new(mr.outputs[2],b.inputs["Base Color"])
    if wood:
        tc=nt.nodes.new("ShaderNodeTexCoord"); mp=nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value=(1.2,14,14)
        n=nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value=3; n.inputs["Detail"].default_value=8; n.inputs["Distortion"].default_value=.6
        r=nt.nodes.new("ShaderNodeValToRGB"); c=hexc(color)
        r.color_ramp.elements[0].position=.3; r.color_ramp.elements[1].position=.75
        r.color_ramp.elements[0].color=tuple(x*.62 for x in c[:3])+(1,); r.color_ramp.elements[1].color=c
        nt.links.new(tc.outputs["Object"],mp.inputs[0]); nt.links.new(mp.outputs[0],n.inputs["Vector"]); nt.links.new(n.outputs[0],r.inputs[0]); nt.links.new(r.outputs[0],b.inputs["Base Color"])
    return m
NAVY=mat("navy","#16294A",.85,fabric=True); IV=mat("ivory","#ECE7DD",.85,fabric=True); SKY=mat("sky","#A9C3DC",.85,fabric=True)
SHELL=mat("shell","#F2EFE8",.38); SHELLN=mat("shelln","#14233D",.35); MET=mat("met","#C9CCD0",.28,1); DARK=mat("dark","#1B2230",.4)
OAK=mat("oak","#C9A57A",.5,wood=True); LED=mat("led","#ffffff",.5,emit="#FFD9A8",es=14); SCR=mat("scr","#0d1626",.15,emit="#7FB2E6",es=1.1)

def smooth(o):
    for p in o.data.polygons: p.use_smooth=True
def box(name,size,loc,rot=(0,0,0),m=None,bev=.02,seg=5,parent=None,sub=0):
    bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; o.name=name
    o.scale=size; bpy.ops.object.transform_apply(scale=True)
    b=o.modifiers.new("b","BEVEL"); b.width=min(bev,min(size)/2*.98); b.segments=seg
    o.location=loc; o.rotation_euler=rot
    if m: o.data.materials.append(m)
    smooth(o)
    if parent: o.parent=parent
    return o
def cushion(size,loc,rot=(0,0,0),m=None,puff=.35):
    """soft upholstered pad: rounded + slightly crowned"""
    bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.subdivide(number_cuts=14); bpy.ops.object.mode_set(mode='OBJECT')
    sx,sy,sz=size
    for v in o.data.vertices:
        x,y,z=v.co*2
        k=(1-abs(x)**4)*(1-abs(y)**4)
        v.co=Vector((x/2*sx,y/2*sy,(z/2*sz)*(1-puff+puff*max(k,0)**.5 if True else 1)))
    b=o.modifiers.new("b","BEVEL"); b.width=min(size)*.16; b.segments=4; b.limit_method='ANGLE'
    s=o.modifiers.new("s","SUBSURF"); s.levels=1; s.render_levels=2
    o.location=loc; o.rotation_euler=rot; o.data.materials.append(m); smooth(o); return o
def tube(pts,r,m,cyc=False):
    c=bpy.data.curves.new("t","CURVE"); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=6; c.resolution_u=16
    s=c.splines.new('BEZIER'); s.bezier_points.add(len(pts)-1); s.use_cyclic_u=cyc
    for p,q in zip(s.bezier_points,pts): p.co=q; p.handle_left_type=p.handle_right_type='AUTO'
    o=bpy.data.objects.new("t",c); col.objects.link(o); c.materials.append(m); return o
def surf(fn,nu,nv,m,thick,mi=None,name="surf",sub=1):
    """parametric surface with thickness; outer material m, inner material mi"""
    vs=[fn(i/(nu-1),j/(nv-1)) for j in range(nv) for i in range(nu)]
    fs=[(j*nu+i,j*nu+i+1,(j+1)*nu+i+1,(j+1)*nu+i) for j in range(nv-1) for i in range(nu-1)]
    me=bpy.data.meshes.new(name); me.from_pydata(vs,[],fs); me.update()
    o=bpy.data.objects.new(name,me); col.objects.link(o); me.materials.append(m); me.materials.append(mi or m)
    s=o.modifiers.new("sol","SOLIDIFY"); s.thickness=thick; s.offset=1; s.material_offset=1; s.material_offset_rim=0; s.use_even_offset=True
    b=o.modifiers.new("b","BEVEL"); b.width=thick*.42; b.segments=4; b.limit_method='ANGLE'; b.angle_limit=math.radians(50)
    ss=o.modifiers.new("ss","SUBSURF"); ss.levels=sub; ss.render_levels=sub
    smooth(o); return o

def area(loc,tgt,size,power,color="#ffffff"):
    l=bpy.data.lights.new("a","AREA"); l.shape='RECTANGLE'; l.size=size[0]; l.size_y=size[1]; l.energy=power; l.color=hexc(color)[:3]
    o=bpy.data.objects.new("a",l); col.objects.link(o); o.location=loc; o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()

# ---------- recliner (x = width, -y = front) ----------
def recliner(body,accent,arm=True,wide=.62):
    a=math.radians
    # seat, back, leg rest, headrest: gentle recline
    seat=cushion((wide,.60,.17),(0,-.02,.45),(a(-9),0,0),body)
    back=cushion((wide,.84,.17),(0,.47,.80),(a(52),0,0),body)
    leg=cushion((wide*.94,.60,.13),(0,-.56,.41),(a(17),0,0),body)
    head=cushion((wide*.66,.23,.11),(0,.655,1.10),(a(54),0,0),accent,.5)
    lum=cushion((wide*.8,.17,.07),(0,.315,.70),(a(52),0,0),accent,.5)
    # under shell
    box("us",(wide+.05,.62,.045),(0,-.01,.355),(a(-9),0,0),DARK,.02)
    box("ub",(wide+.05,.86,.04),(0,.555,.735),(a(52),0,0),DARK,.02)
    box("ul",(wide*.92,.56,.035),(0,-.555,.335),(a(17),0,0),DARK,.015)
    if arm:
        for s in(-1,1):
            x=s*(wide/2+.085)
            box("arm",(.115,.60,.075),(x,.06,.655),(a(-3),0,0),accent if body!=accent else body,.034,8)
            tube([(x,-.16,.62),(x,-.12,.42),(x*.92,.02,.33)],.016,MET); tube([(x,.28,.64),(x,.24,.44),(x*.92,.1,.33)],.016,MET)
def base_round(r=.36):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=.03,location=(0,.06,.015),vertices=96); o=bpy.context.object; o.data.materials.append(MET); b=o.modifiers.new("b","BEVEL"); b.width=.01; b.segments=4; smooth(o)
    bpy.ops.mesh.primitive_cylinder_add(radius=.05,depth=.32,location=(0,.06,.18),vertices=64); o=bpy.context.object; o.data.materials.append(MET); smooth(o)

def ushape(t,hw,yb,yf,r):
    """U path open to the front: t 0..1 -> x,y"""
    segs=[(yb-r)-yf, math.pi/2*r, 2*(hw-r), math.pi/2*r, (yb-r)-yf]; L=sum(segs); d=t*L
    if d<segs[0]: return (-hw,yf+d)
    d-=segs[0]
    if d<segs[1]: a=d/r; return (-hw+r-r*math.cos(a), yb-r+r*math.sin(a))
    d-=segs[1]
    if d<segs[2]: return (-hw+r+d,yb)
    d-=segs[2]
    if d<segs[3]: a=d/r; return (hw-r+r*math.sin(a), yb-r+r*math.cos(a))
    d-=segs[3]; return (hw,yb-r-d)

def essential():
    recliner(NAVY,SKY); base_round()
    # low wrap-around felt screen, in 3 modular panels, lower at the front
    def pan(t0,t1):
        def f(u,v):
            t=t0+(t1-t0)*u; x,y=ushape(t,.60,1.02,-.28,.42)
            k=min(1,max(0,(y+.28)/.9)); top=.88+.52*(k*k*(3-2*k))
            return (x,y,.10+(top-.10)*v)
        surf(f,34,14,IV,.045,SKY)
    for a,b in((0,.327),(.333,.667),(.673,1)): pan(a,b)
    for s in(-1,1):
        for y in(-.18,.42): tube([(s*.60,y,.12),(s*.60,y,.0)],.014,MET)
    for x in(-.2,.2): tube([(x,1.02,.12),(x,1.02,0)],.014,MET)
    # side tablet + usb block
    box("tab",(.24,.30,.022),(-.44,-.20,.70),m=OAK,bev=.01); 
    box("usb",(.07,.045,.018),(-.44,-.08,.718),m=DARK,bev=.006)

def signature():
    recliner(IV,SKY); base_round(.40)
    # enveloping canopy: ovoid shell cut by an oblique front plane
    cx,cy,cz=0,.22,.86; rx,ry,rz=.76,1.0,.98
    def f(u,v):
        # u angle around opening, v from back pole to the rim; axis tilted forward/up
        th=2*math.pi*u; ph=v*math.radians(118)
        lx=math.sin(ph)*math.cos(th); lz=math.sin(ph)*math.sin(th); ly=math.cos(ph)
        tilt=math.radians(-14); y=ly*math.cos(tilt)-lz*math.sin(tilt); z=ly*math.sin(tilt)+lz*math.cos(tilt)
        zz=cz+z*rz
        if zz<.13: zz=.13+(zz-.13)*.05
        return (cx+lx*rx,cy+y*ry,zz)
    o=surf(f,97,40,SHELL,.05,NAVY)
    # LED ring inside the rim
    pts=[f(i/40,.93) for i in range(40)]; pts=[(p[0]*.945,p[1]+.02,cz+(p[2]-cz)*.945) for p in pts if p[2]>.55]
    pts.sort(key=lambda p: math.atan2(p[2]-cz,p[0]) if math.atan2(p[2]-cz,p[0])>-math.pi/2 else math.atan2(p[2]-cz,p[0])+2*math.pi)
    tube(pts,.009,LED)
    box("tab",(.20,.26,.022),(.47,-.16,.70),m=OAK,bev=.01)
    for s in(-1,1): box("spk",(.10,.02,.16),(s*.40,.80,1.16),(math.radians(-15),0,s*math.radians(-28)),DARK,.012)

SKYL=mat("skyl","#B9CDE0",.85,fabric=True)
def pro():
    recliner(NAVY,IV); base_round(.40)
    H=1.98
    # tall rounded enclosure, 3 upholstered panels, wood plinth, roof with light, sliding front screen
    def pan(t0,t1,m,mi):
        def f(u,v):
            x,y=ushape(t0+(t1-t0)*u,.86,1.16,-.92,.38); return (x,y,.10+(H-.10)*v)
        surf(f,40,8,m,.06,mi)
    for a,b in((0,.262),(.268,.732),(.738,1)): pan(a,b,SKYL,IV)
    def pl(u,v): x,y=ushape(u,.86,1.16,-.92,.38); return (x,y,.0+.10*v)
    surf(pl,90,3,OAK,.05,OAK)
    # roof
    def slab(z,h,m,hw,yb,yf,r):
        pts=[ushape(i/80,hw,yb,yf,r) for i in range(81)]
        me=bpy.data.meshes.new("roof"); vs=[(x,y,z) for x,y in pts]+[(x,y,z+h) for x,y in pts]; n=len(pts)
        fs=[tuple(range(n))[::-1],tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
        me.from_pydata(vs,[],fs); me.update(); o=bpy.data.objects.new("roof",me); col.objects.link(o); me.materials.append(m)
        b=o.modifiers.new("b","BEVEL"); b.width=.012; b.segments=3; return o
    slab(H,.07,SHELL,.93,1.23,-.94,.44)
    slab(0,.03,mat("mat","#8FA3B8",.95,fabric=True),.86,1.16,-.92,.38)
    area((0,.1,H-.04),(0,.1,0),(1.2,1.4),22,"#FFE6C4")
    tube([(-.74,-.72,H-.02),(-.74,.70,H-.02),(-.42,1.04,H-.02),(.42,1.04,H-.02),(.74,.70,H-.02),(.74,-.72,H-.02)],.010,LED)
    # partially open slatted sliding screen at the front
    for i in range(9): box("sl",(.052,.03,H-.13),(.84-i*.075,-.95,.10+(H-.13)/2),m=OAK,bev=.008)
    box("rail",(1.78,.05,.035),(0,-.95,H-.02),m=DARK,bev=.008); box("railb",(1.78,.05,.02),(0,-.95,.09),m=DARK,bev=.006)
    # control screen outside left edge + side table
    box("scr0",(.012,.17,.25),(-.925,-.72,1.30),m=DARK,bev=.005); box("scr",(.004,.145,.22),(-.933,-.72,1.30),m=SCR,bev=.002)
    box("tab",(.26,.36,.024),(.62,-.10,.70),m=OAK,bev=.01); tube([(.62,-.10,.69),(.70,-.10,.45),(.79,-.10,.40)],.014,MET)

{"essential":essential,"signature":signature,"pro":pro}[model]() if model!="trio" else None
if model=="trio":
    def grp(fn,x,y,rz):
        before=set(bpy.data.objects); fn(); e=bpy.data.objects.new("E",None); col.objects.link(e)
        for o in set(bpy.data.objects)-before-{e}:
            if o.parent is None: o.parent=e
        e.location=(x,y,0); e.rotation_euler=(0,0,rz)
    grp(essential,-2.15,-.55,math.radians(16)); grp(signature,0.05,0,math.radians(2)); grp(pro,2.45,.35,math.radians(-14))

# ---------- set ----------
w=bpy.data.worlds.new("w"); sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes["Background"]
scene = view.startswith("room")
if not scene:
    F=mat("cyc","#EDEBE6",.7)
    def cyc(u,v):
        x=-14+28*u; s=v*20
        if s<9: return (x,-6+s,0) if True else 0
        R=2.0; 
        if s<9+R*math.pi/2: a=(s-9)/R; return (x,3+R*math.sin(a),R-R*math.cos(a))
        return (x,5,R+s-9-R*math.pi/2)
    c=surf(cyc,4,120,F,.01); c.modifiers.clear()
    fl=box("fl",(40,14,.02),(0,-12,-.012),m=F,bev=.001)
    bg.inputs[0].default_value=hexc("#F3F5F8"); bg.inputs[1].default_value=.55
    area((-3.6,-3.2,4.2),(0,0,.7),(2.6,2.6),330,"#FFF6EA"); area((4.2,-2.6,2.6),(0,0,.8),(2,3),110,"#DCE8F7"); area((0,3.2,4.6),(0,0,.9),(4,1.2),170)
else:
    # calm workplace lounge at dusk/daylight
    wall=mat("wall","#E4E1DA",.9); navyw=mat("nw","#1A2C49",.8); floor=mat("floor","#B99B78",.45,wood=True)
    box("floor",(16,12,.05),(0,0,-.026),m=floor,bev=.001)
    box("back",(16,.1,3.4),(0,3.0,1.7),m=navyw,bev=.001)
    for i in range(46): box("lam",(.045,.05,3.4),(-1.2+i*.105,2.93,1.7),m=OAK,bev=.004)
    box("ceil",(16,12,.05),(0,0,3.42),m=wall,bev=.001)
    # window wall on the left
    for i in range(7): box("mul",(.06,.06,3.4),(-5.2,-4+i*1.3,1.7),m=DARK,bev=.004)
    box("sill",(.12,9,.12),(-5.2,0,.06),m=DARK,bev=.004)
    bg.inputs[0].default_value=hexc("#CFE0F2"); bg.inputs[1].default_value=1.5
    area((-5.6,-.6,2.0),(0,0,.8),(6,3.2),620,"#EAF2FF"); area((1.5,-4.5,3.2),(0,0,.8),(3,2),95,"#FFE9CF"); area((3.5,1.0,3.3),(2,1,0),(2,2),70,"#FFE2BD")
    # rug, plant
    bpy.ops.mesh.primitive_cylinder_add(radius=1.75 if model!="trio" else 3.6,depth=.02,location=(0,-.05,.008),vertices=128); bpy.context.object.data.materials.append(mat("rug","#C6D3E0",.95,fabric=True))
    pot=(-2.75,1.75) if model!="trio" else (-4.2,2.0)
    bpy.ops.mesh.primitive_cone_add(radius1=.20,radius2=.27,depth=.5,location=(*pot,.25),vertices=64); bpy.context.object.data.materials.append(SHELL); smooth(bpy.context.object)
    G=mat("leaf","#3F5F4B",.45); random.seed(4)
    for i in range(34):
        a=random.uniform(0,6.28); L=random.uniform(.5,1.05); e=random.uniform(.55,1.35); w0=random.uniform(.05,.085)
        def lf(u,v,a=a,L=L,e=e,w0=w0):
            r=L*v*math.cos(e*(1-.45*v)); z=.5+L*v*math.sin(e*(1-.35*v))-.12*v*v; s=(u-.5)*2*w0*math.sin(math.pi*min(1,v*.93+.06))
            return (pot[0]+r*math.cos(a)-s*math.sin(a),pot[1]+r*math.sin(a)+s*math.cos(a),z)
        o=surf(lf,3,9,G,.003); o.modifiers.remove(o.modifiers["b"])
    # floor lamp
    if model!="trio":
        lx,ly=2.05,1.75; tube([(lx,ly,0),(lx,ly,.8),(lx,ly,1.55)],.011,DARK)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.15,location=(lx,ly,1.68),segments=48,ring_count=24); o=bpy.context.object; o.data.materials.append(mat("globe","#ffffff",.5,emit="#FFE0B5",es=5)); smooth(o)

cam=bpy.data.cameras.new("c"); co=bpy.data.objects.new("c",cam); col.objects.link(co); sc.camera=co
V={ "studio":((-2.9,-4.3,1.75),(0,.12,.78),58), "front":((.0,-5.2,1.45),(0,.1,.82),58), "side":((-5.0,-.6,1.35),(0,.1,.78),58), "detail":((-1.15,-1.75,1.55),(.0,.28,.80),42),
    "room":((-2.5,-4.6,1.55),(.12,.2,.92),44), "trio":((0,-9.4,1.9),(.15,0,.92),46), "roomtrio":((-.6,-7.4,1.5),(.15,.3,1.12),38)}
loc,t,lens=V[view]
if model=="pro" and view in("studio","front","side"): t=(0,.1,.98); loc=tuple(Vector(t)+(Vector(loc)-Vector(t))*1.32)
if model=="signature" and view in("studio","front","side"): t=(0,.12,.90); loc=tuple(Vector(t)+(Vector(loc)-Vector(t))*1.18)
if model=="pro" and view=="detail": loc,t,lens=(-.55,-2.9,1.55),(.02,.3,.95),40
if model=="pro" and view=="room": loc=(-2.6,-5.6,1.6); t=(.2,.25,1.12)
co.location=loc; co.rotation_euler=(Vector(t)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); cam.lens=lens
cam.dof.use_dof=scene or view=="detail"; cam.dof.focus_distance=(Vector(t)-Vector(loc)).length-.25; cam.dof.aperture_fstop=4.0
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=spp; sc.cycles.use_denoising=True; sc.cycles.use_adaptive_sampling=True; sc.cycles.max_bounces=7
sc.view_settings.view_transform='AgX'; 
try: sc.view_settings.look='AgX - Medium High Contrast'
except Exception as e: print(e)
sc.view_settings.exposure=.62 if not scene else .1
sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.filepath=out; sc.render.image_settings.file_format='PNG'
bpy.ops.render.render(write_still=True)
