"""Rendus Cycles (bpy). Usage : python render.py <vue> [draft] ; vues : voir VIEWS.
Ressources externes (HDRI, bois, accessoires de scène) : dossier RS_ASSETS, voir assets.py."""
import bpy, bmesh, json, math, os, sys
import numpy as np
from mathutils import Vector, noise
from params import *
from feasibility import FOLD, wet_section

AS = os.environ.get("RS_ASSETS", str(Path(__file__).parent / "assets"))
RD = OUT / "renders"
ANCH = {}
S = 0.001
rng = np.random.default_rng(4)

# ------------------------------------------------------------------ base
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); ANCH.clear(); MATS.clear()
MATS = {}
def rgb(h):
    h = h.lstrip("#"); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return tuple((x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4) for x in c) + (1,)

def material(name, color, kind="woven", pitch=.9, rough=.6, bump=.3, sheen=.0, spec=.4):
    k = (name, color, kind, pitch)
    if k in MATS: return MATS[k]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; lk = nt.links.new
    b = N["Principled BSDF"]; b.inputs["Roughness"].default_value = rough
    b.inputs["Specular IOR Level"].default_value = spec
    if sheen: b.inputs["Sheen Weight"].default_value = sheen; b.inputs["Sheen Roughness"].default_value = .45
    base = rgb(color)
    uv = N.new("ShaderNodeUVMap"); uv.uv_map = "UV"
    nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = .012 if kind != "suede" else .02; nz.inputs["Detail"].default_value = 5; lk(uv.outputs[0], nz.inputs["Vector"])
    mr = N.new("ShaderNodeMapRange"); lk(nz.outputs[0], mr.inputs[0]); mr.inputs[1].default_value = .3; mr.inputs[2].default_value = .7; mr.inputs[3].default_value = .88; mr.inputs[4].default_value = 1.1
    mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = 1
    mx.inputs[6].default_value = base; lk(mr.outputs[0], mx.inputs[7]); lk(mx.outputs[2], b.inputs["Base Color"])
    bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump; bp.inputs["Distance"].default_value = .0004; lk(bp.outputs[0], b.inputs["Normal"])
    if kind == "suede":
        n2 = N.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = .9; n2.inputs["Detail"].default_value = 3; lk(uv.outputs[0], n2.inputs["Vector"]); h = n2.outputs[0]
    elif kind == "dots":
        v = N.new("ShaderNodeTexVoronoi"); v.inputs["Randomness"].default_value = 0; v.inputs["Scale"].default_value = 1/6; lk(uv.outputs[0], v.inputs["Vector"])
        r = N.new("ShaderNodeMapRange"); lk(v.outputs["Distance"], r.inputs[0]); r.inputs[1].default_value = .34; r.inputs[2].default_value = .26; h = r.outputs[0]; bp.inputs["Distance"].default_value = .0008; bp.inputs["Strength"].default_value = 1
        c2 = N.new("ShaderNodeMix"); c2.data_type = "RGBA"; lk(h, c2.inputs[0]); lk(mx.outputs[2], c2.inputs[6]); c2.inputs[7].default_value = tuple(min(1, x*1.6+.02) for x in base[:3])+(1,); lk(c2.outputs[2], b.inputs["Base Color"])
    elif kind == "plain": h = nz.outputs[0]
    else:
        sp = N.new("ShaderNodeSeparateXYZ"); lk(uv.outputs[0], sp.inputs[0]); out = []
        for ax, k_ in ((0, 1.), (1, 1. if kind == "woven" else .35)):
            f = N.new("ShaderNodeMath"); f.operation = "MULTIPLY"; lk(sp.outputs[ax], f.inputs[0]); f.inputs[1].default_value = 2*math.pi/pitch*k_
            s_ = N.new("ShaderNodeMath"); s_.operation = "SINE"; lk(f.outputs[0], s_.inputs[0]); out.append(s_.outputs[0])
        q = N.new("ShaderNodeMath"); q.operation = "MULTIPLY"; lk(out[0], q.inputs[0]); lk(out[1], q.inputs[1]); h = q.outputs[0]
        cm = N.new("ShaderNodeMapRange"); lk(h, cm.inputs[0]); cm.inputs[1].default_value = -1; cm.inputs[3].default_value = .9; cm.inputs[4].default_value = 1.07
        m2 = N.new("ShaderNodeMix"); m2.data_type = "RGBA"; m2.blend_type = "MULTIPLY"; m2.inputs[0].default_value = 1; lk(mx.outputs[2], m2.inputs[6]); lk(cm.outputs[0], m2.inputs[7]); lk(m2.outputs[2], b.inputs["Base Color"])
    lk(h, bp.inputs["Height"]); MATS[k] = m
    return m

def mesh(name, V, F, UV, mat, smooth=True, thick=0):
    me = bpy.data.meshes.new(name); V = np.asarray(V, float)
    me.from_pydata((V*S).tolist(), [], F if isinstance(F, list) else F.tolist())
    if UV is not None:
        l = me.uv_layers.new(name="UV"); vi = np.empty(len(me.loops), int); me.loops.foreach_get("vertex_index", vi)
        l.data.foreach_set("uv", np.asarray(UV, float)[vi].ravel())
    me.materials.append(mat); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    if smooth: me.polygons.foreach_set("use_smooth", [True]*len(me.polygons))
    if thick: s = o.modifiers.new("t", "SOLIDIFY"); s.thickness = thick*S; s.offset = -1
    me.update(); return o

def grid(name, fn, nu, nv, mat, thick=0, closed_u=False):
    """fn(U,V in [0,1]) -> x,y,z,uvx,uvy (tableaux)."""
    U, V = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv)); x, y, z, a, b = fn(U, V)
    i = np.arange(nu*nv).reshape(nv, nu)
    F = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
    return mesh(name, np.stack([x, y, z], -1).reshape(-1, 3), F, np.stack([a, b], -1).reshape(-1, 2), mat, thick=thick)

def fbm(x, y, sc, seed=0, oct_=4):
    """bruit gaussien lissé, vectorisé (somme de cosinus) dans [-1,1] env."""
    r = np.random.default_rng(seed); out = np.zeros_like(x, float); amp = 1; tot = 0
    for o in range(oct_):
        for _ in range(7):
            a = r.uniform(0, 2*math.pi); k = 2*math.pi/sc*(2**o)*r.uniform(.6, 1.4)
            out += amp*np.cos(k*(x*math.cos(a)+y*math.sin(a))+r.uniform(0, 6.28))/2.6
        tot += amp; amp *= .5
    return out/tot

# ------------------------------------------------------------------ relief du tapis
CREASE = 1.0
def gz(x, y):
    x = np.asarray(x, float); y = np.asarray(y, float)
    z = .9*(1+fbm(x, y, 420, 1, 3))
    for f in FX: z = z + CREASE*2.6*np.exp(-np.abs(x-f)/9)
    for f in FY: z = z + CREASE*2.0*np.exp(-np.abs(y-f)/8)
    return z

def xr(y, x0=0, x1=L, r=R_CORNER, y0=0, y1=W, fr=True, bk=True):
    """retrait des bords dû aux coins arrondis"""
    d = np.zeros_like(y)
    if fr: d = np.maximum(d, np.where(y-y0 < r, r-np.sqrt(np.maximum(r*r-(r-(y-y0))**2, 0)), 0))
    if bk: d = np.maximum(d, np.where(y1-y < r, r-np.sqrt(np.maximum(r*r-(r-(y1-y))**2, 0)), 0))
    return x0+d, x1-d

def sheet(name, x0, y0, w, h, dz, mat, nu, nv, corners=(False, False), thick=0, zf=None, bow=None):
    def fn(U, V):
        y = y0+h*V
        a, b = xr(y, x0, x0+w, y0=y0, y1=y0+h, fr=corners[0], bk=corners[1]); x = a+(b-a)*U
        z = (zf(x, y) if zf else gz(x, y)) + dz
        return x, y, z, x, y
    return grid(name, fn, nu, nv, mat, thick)

def frames(P, closed=False):
    P = np.asarray(P, float); T = (np.roll(P, -1, 0)-np.roll(P, 1, 0)) if closed else np.gradient(P, axis=0)
    return P, T/np.maximum(np.linalg.norm(T, axis=1, keepdims=True), 1e-9)

def sweep(name, P, Wd, prof, mat, closed=False, vscale=1):
    """balaye un profil (w,n) le long de P ; Wd = direction de largeur par point."""
    P, T = frames(P, closed); Wd = np.asarray(Wd, float)
    if Wd.ndim == 1: Wd = np.repeat(Wd[None], len(P), 0)
    Wd = Wd-(Wd*T).sum(1, keepdims=True)*T; Wd /= np.linalg.norm(Wd, axis=1, keepdims=True); Nn = np.cross(T, Wd)
    pr = np.asarray(prof, float); m = len(pr); n = len(P)
    V = P[:, None]+Wd[:, None]*pr[None, :, :1]+Nn[:, None]*pr[None, :, 1:]
    ds = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    pl = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pr, axis=0), axis=1))]
    UV = np.stack([np.repeat(pl[None], n, 0), np.repeat(ds[:, None], m, 1)*vscale], -1)
    F = []
    for i in range(n if closed else n-1):
        j = (i+1) % n
        for a in range(m): c = (a+1) % m; F.append([i*m+a, i*m+c, j*m+c, j*m+a])
    if not closed: F += [list(range(m))[::-1], [(n-1)*m+a for a in range(m)]]
    return mesh(name, V.reshape(-1, 3), F, UV.reshape(-1, 2), mat)

def flat_prof(w, t, off=0):
    a, r = w/2, t/2; return [(-a, -r*.4+off), (-a+r, -r+off), (a-r, -r+off), (a, -r*.4+off), (a, r*.4+off), (a-r, r+off), (-a+r, r+off), (-a, r*.4+off)]

def smooth_path(pts, n=60):
    """Catmull-Rom"""
    P = np.asarray(pts, float); P = np.vstack([2*P[0]-P[1], P, 2*P[-1]-P[-2]]); out = []
    for i in range(1, len(P)-2):
        for t in np.linspace(0, 1, max(3, n//(len(P)-3)), endpoint=False):
            a, b, c, d = P[i-1:i+3]; out.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    out.append(P[-2]); return np.array(out)

def stitches(name, paths, mat, pitch=3.4, ln=2.5, r=.28, lift=.25):
    V, F = [], []
    for P in paths:
        P = np.asarray(P, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
        s = np.arange(pitch/2, d[-1]-ln/2, pitch)
        c = np.stack([np.interp(s, d, P[:, k]) for k in range(3)], -1); e = np.stack([np.interp(s+.5, d, P[:, k]) for k in range(3)], -1)
        for p, q in zip(c, e):
            t = (q-p)/max(np.linalg.norm(q-p), 1e-9); sd = np.cross(t, (0, 0, 1)); sd /= max(np.linalg.norm(sd), 1e-9); up = np.cross(sd, t); k = len(V)
            for u, sc in ((-.5, .35), (-.3, 1), (.3, 1), (.5, .35)):
                o = p+t*u*ln+up*(lift if abs(u) < .4 else 0)
                V += [o+sd*r*sc, o+up*r*sc, o-sd*r*sc, o-up*r*sc]
            for a in range(3):
                for b in range(4): F.append([k+a*4+b, k+a*4+(b+1) % 4, k+a*4+4+(b+1) % 4, k+a*4+4+b])
    return mesh(name, V, F, None, mat) if V else None

def line3(x0, y0, x1, y1, dz=0, zf=gz, n=None):
    n = n or max(8, int(math.hypot(x1-x0, y1-y0)/4)); x = np.linspace(x0, x1, n); y = np.linspace(y0, y1, n)
    return np.stack([x, y, zf(x, y)+dz], -1)

def imp(solid, mat, name, loc=(0, 0, 0), rot=(0, 0, 0), scale=1):
    """pièce CadQuery -> maillage Blender"""
    vs, fs = solid.val().tessellate(.08, .2); V = [(v.x, v.y, v.z) for v in vs]
    o = mesh(name, V, [list(f) for f in fs], [(v[0], v[1]) for v in V], mat, smooth=False)
    o.location = Vector(loc)*S; o.rotation_euler = rot; o.scale = (scale,)*3
    b = o.modifiers.new("b", "BEVEL"); b.width = .0004; b.segments = 2; b.limit_method = "ANGLE"
    return o

# ------------------------------------------------------------------ logo
def logo(width, mat, place):
    """place(x,y) -> (x,y,z) ; centré ; mot RIPOSE seul (accolé au croissant de l'icône, il se lisait « CRIPOSE »)"""
    cu = bpy.data.curves.new("logo", "FONT"); cu.font = bpy.data.fonts.load("/usr/share/fonts/opentype/inter/Inter-SemiBold.otf"); cu.body = "RIPOSE"; cu.space_character = 1.32; cu.size = 1; cu.resolution_u = 6
    o = bpy.data.objects.new("logo", cu); bpy.context.collection.objects.link(o); bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o); bpy.data.objects.remove(o)
    V = np.array([v.co for v in me.vertices]); x0, x1 = V[:, 0].min(), V[:, 0].max(); capH = V[:, 1].max()
    k = width/(x1-x0); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces)
    bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > .1], cuts=3)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    V = np.array([v.co for v in bm.verts]); F = [[v.index for v in f.verts] for f in bm.faces]
    P = np.c_[-width/2+(V[:, 0]-x0)*k, (V[:, 1]-capH/2)*k]
    mesh("logo", [place(*p) for p in P], F, P, mat, smooth=False)

# ------------------------------------------------------------------ formes garnies
def smax(a, b, k): h = np.clip(.5+.5*(b-a)/k, 0, 1); return b*h+a*(1-h)+k*h*(1-h)
def zB(x, y, fill=1.0):
    u = np.clip(np.abs(x-(B["x"]+B["w"]/2))/(B["iw"]/2), 0, 1); d = B["depth"]
    side = (1-u**4.2)**.62
    v = np.clip((y-B["y0"])/34, 0, 1); front = np.sqrt(np.clip(1-(1-v)**2.4, 0, 1))
    back = np.where(y > B["y1"]-26, np.clip((B["y3"]-y)/(B["y3"]-B["y1"]+26), 0, 1)**.72, 1)
    z = d*side*front*back
    env = side*front*np.clip(back, 0, 1)
    t = np.clip((y-B["y0"])/B["face_h"], 0, 1)
    for s in (-1, 1):       # plis de tête, estompés vers l'avant
        xc = B["x"]+B["w"]/2+s*58; z = z-env*6.0*np.exp(-((x-xc-6*s*(1-t))/7)**2)*t**1.5
    lisse = 1-.93*np.exp(-((x-LOGO_POCKET[0])/50)**4-((y-LOGO_POCKET[1])/24)**4)      # le transfert raidit le tissu
    z = z+env*lisse*(3.6*fbm(x*1.3, y*.6, 115, 11)+1.9*fbm(x*1.2, y*.8, 46, 12, 3)+2.2*np.abs(fbm(x*.8, y*1.5, 90, 13, 2)))
    z = np.minimum(z*(.9+.1*np.cos((x-400)/62)), d+3)
    return np.maximum(z, 0)*fill
DH = D["depth"]
def zD(x, y, fill=1.0):
    z = np.zeros_like(np.asarray(x, float)); x0 = D["x"]+SA
    for i, c in enumerate(D["comps"]):
        u = np.clip(np.abs(x-(x0+c/2))/(c/2), 0, 1); h = (DH, 17, 15)[i]
        v = np.clip((y-D["y"]-SA)/14, 0, 1); fr = np.sqrt(np.clip(1-(1-v)**2, 0, 1))
        z = np.maximum(z, np.where(u < 1, h*(1-u**(12 if i == 0 else 2.6))**.6*fr*(1-.25*np.clip((y-560)/70, 0, 1)), 0)); x0 += c
    return np.maximum(z+np.clip(z/8, 0, 1)*(1.3*fbm(x, y, 60, 21, 3)+.9*np.abs(fbm(x*1.6, y*.7, 40, 22, 2))), 0)*fill

ARC_R = C["w"]/(1.6*math.pi)
def wet_pt(s, f):
    """point du sac garni : s abscisse depuis le fond, f fraction de périmètre (0 = flanc droit, 0-0,5 = dessus)"""
    s = np.asarray(s, float); f = np.asarray(f, float) % 1
    n0 = C["use_h"]-C["neck"]; e = np.clip(s/52, 0, 1); rd = np.sqrt(np.clip(1-(1-e)**2, 0, 1))
    w = C["fw"]*(.74+.26*rd); h = C["fh"]*(.42+.58*rd)
    a = 2*math.pi*f; p = 3.0
    X = np.sign(np.cos(a))*np.abs(np.cos(a))**(2/p)*w/2; Z = np.sign(np.sin(a))*np.abs(np.sin(a))**(2/p)*h/2+C["fh"]/2+1
    Z = np.where(Z < C["fh"]/2, np.maximum(Z, 1.5+0*Z), Z)
    k = np.clip((s-n0)/C["neck"], 0, 1); k = k*k*(3-2*k)
    u = np.where(f < .5, 1-4*f, -1+4*(f-.5)); ang = -math.pi/2+u*.8*math.pi; r = ARC_R*(1+np.where(f < .5, -.012, .012))
    Xm = r*np.cos(ang); Zm = ARC_R+8+r*np.sin(ang)
    x = X*(1-k)+Xm*k; z = Z*(1-k)+Zm*k
    wr = (np.sin(2*math.pi*9*f+2*fbm(s, f*480, 150, 31))*2.6*np.sin(math.pi*np.clip((s-n0+70)/(C["neck"]+70), 0, 1))
          + 2.4*fbm(s, f*480, 120, 32)*(1-k)+1.0*fbm(s, f*480, 40, 33, 3)*(1-k))
    nx, nz = np.cos(a), np.sin(a); low = np.clip(z/6, 0, 1)
    return C["xc"]+x+wr*nx*(1-k*.7), C["y_base"]+s, np.maximum(z+wr*nz*(1-k*.7)*low, 1.2)

# ------------------------------------------------------------------ station ouverte
def mats(v, pitch):
    V = VERSIONS[v]; c = lambda k: COLORS[V[k]]
    dark = v != "V03"
    thr = {"V01": "#5C6670", "V02": "#4A4F55", "V03": "#5B7088"}[v]
    return dict(
        M1=material("M1", c("M1"), pitch=pitch, rough=.62, bump=.35, spec=.35), M1i=material("M1tpu", c("M1"), "plain", rough=.38, bump=.1),
        M2=material("M2", c("M2"), "suede", rough=.95, bump=.8, sheen=.25, spec=.5),
        B=material("M3B", c("B"), pitch=pitch*.7, rough=.55, bump=.2), D=material("M3D", c("D"), pitch=pitch*.7, rough=.55, bump=.2), C=material("M3C", c("C"), pitch=pitch*.7, rough=.5, bump=.2),
        T=material("trim", c("trim"), "rib", pitch=1.5, rough=.75, bump=.6), P=material("plast", c("trim"), "plain", rough=.42, bump=.08),
        G=material("M4", c("M4"), "dots", rough=.6), H=material("hook", c("trim"), "suede", rough=.95, bump=1.0), Z=material("zip", c("trim"), "plain", rough=.33, bump=.05),
        S=material("thread", thr, "plain", rough=.7), LO=material("logo", c("logo"), "plain", rough=.5, bump=.02), LI=material("logoin", c("logo_in"), "plain", rough=.5, bump=.02),
        K=material("gap", "#050506", "plain", rough=.9))

def bind_profile(z0, z1): m = (z0+z1)/2; h = (z1-z0)/2+.5; return [(-.6, 0), (-.3, h*.8), (1.2, h), (BIND-1, h), (BIND, h-.5), (BIND, -h+.5), (BIND-1, -h), (1.2, -h), (-.3, -h*.8)]

def perimeter(n=16):
    from patterns import rrect
    P = rrect(0, 0, L, W, (R_CORNER,)*4, n); out = []
    for a, b in zip(P, P[1:]+P[:1]):
        k = max(1, int(math.dist(a, b)/8)); out += [(a[0]+(b[0]-a[0])*i/k, a[1]+(b[1]-a[1])*i/k) for i in range(k)]
    return np.array(out)

def ubind(name, x0, y0, x1, y1, zf, m, rear=False, r=10):
    """bordure en U (gauche, avant, droite) d'une pochette"""
    pts = [(x0, y1)]+[(x0, y1+(y0+r-y1)*i/30) for i in range(1, 31)]+[(x0+r-r*math.cos(a), y0+r-r*math.sin(a)) for a in np.linspace(0, math.pi/2, 9)[1:]]
    pts += [(x0+r+(x1-x0-2*r)*i/30, y0) for i in range(1, 31)]+[(x1-r+r*math.sin(a), y0+r-r*math.cos(a)) for a in np.linspace(0, math.pi/2, 9)[1:]]+[(x1, y0+r+(y1-y0-r)*i/30) for i in range(1, 31)]
    p = np.array(pts); P = np.c_[p, zf(p[:, 0], p[:, 1])]; _, T = frames(P); In = np.stack([-T[:, 1], T[:, 0], 0*T[:, 0]], -1)
    sweep(name, P, In, [(-.4, 0), (0, 1.1), (1, 1.5), (BIND-1, 1.5), (BIND, 1.0), (BIND, -.6), (0, -.8)], m["T"])
    Q = P+In*10; Q[:, 2] += 1.75; return Q

def open_station(v="V01", pitch=.9, wet=True, flap_open=False, phone=False, lv=lambda k: 0, straps=True, fill=1.0):
    """lv(rang) -> décalage Z (vue éclatée)"""
    m = mats(v, pitch); A = ANCH; z = lambda k: lv(k)
    th1, th2 = MAT["M1"]["th"], MAT["M2"]["th"]
    # base
    def bfn(U, V):
        y = W*V; a, b = xr(y); x = a+(b-a)*U; return x, y, gz(x, y)+z(0), x, y
    grid("RS-01", bfn, 420, 340, m["M1i"] if not lv(1) else m["M1i"], thick=.5)
    A["RS-01"] = (70, 400 if lv(1) else 425, z(0)+2)
    sheet("RS-02", 0, 0, L, A_CUT_Y, .9+z(2), m["M2"], 420, 200, (True, False), thick=.7); A["RS-02"] = (400, 130, z(2)+3)
    for i, g in enumerate(GRIP): sheet("RS-03", *g, -1.4+z(-1), m["G"], 200, 16, thick=.9)
    A["RS-03"] = (300, 90, z(-1))
    P = line3(1, 387.5, L-1, 387.5, 1.7+z(3), n=200); sweep("RS-04", P, (0, 1, 0), flat_prof(25, .8), m["T"]); A["RS-04"] = (560, 387, z(3)+3)
    stitches("s4", [line3(14, 378, L-14, 378, 2.15+z(3)), line3(14, 397, L-14, 397, 2.15+z(3))], m["S"])
    if lv(1): sheet("RS-05", *REINF, z(1), m["M1"], 80, 12, thick=.5); A["RS-05"] = (400, 630, z(1)+2)
    # bordure périphérique
    p = perimeter(); zz = gz(p[:, 0], p[:, 1])+.45+z(1.4); P = np.c_[p, zz]; _, T = frames(P, True); In = np.stack([-T[:, 1], T[:, 0], 0*T[:, 0]], -1)
    sweep("RS-27", P, In, bind_profile(-.9, .9), m["T"], True); A["RS-27"] = (4, 180, z(1.4)+2)
    Q = P+In*10.4; Q[:, 2] += 1.45; stitches("s27", [np.vstack([Q, Q[:1]])], m["S"])
    # --- pochette propre
    bx0, by0, bw = B["x"], B["y"], B["w"]
    if lv(1): sheet("RS-06", bx0, by0, bw, W-by0, z(3), m["B"], 80, 80, thick=.4); A["RS-06"] = (bx0+18, by0+150, z(3)+2)
    dz = z(4)
    hB = lambda x, y: gz(x, y)+1.2+zB(x, y, fill)
    sheet("RS-07", bx0+3, by0+3, bw-6, B["y1"]-by0-3, dz, m["B"], 300, 240, zf=hB, thick=.3); A["RS-07"] = (330, 500, dz+50*fill)
    dz8 = z(6) if lv(1) else 0
    sheet("RS-08", bx0+3, B["y2"], bw-6, B["y3"]-B["y2"]+4, dz8, m["B"], 260, 12, zf=hB, thick=.3); A["RS-08"] = (300, 634, dz8+14)
    dz9 = z(5.2) if lv(1) else 0
    for a, b in ((B["y1"]-1, B["zip_c"]-.5), (B["zip_c"]+.5, B["y2"]+1)): sheet("RS-09", bx0+SA-6, a, B["iw"]+12, b-a, .7+dz9, m["Z"], 260, 8, zf=hB, thick=.9)
    sheet("zipgap", bx0+SA, B["zip_c"]-1, B["iw"], 2, .1+dz9, m["K"], 100, 3, zf=hB); A["RS-09"] = (480, 620, dz9+30*fill)
    ed = lambda y, o, s=0: line3(bx0+16, y, bx0+bw-16, y, o, hB, 90)
    stitches("s9", [ed(B["y1"]-4, .5+dz), ed(B["y2"]+4, .5+dz8)], m["S"])
    if fill > .5:   # coutures des plis de tête et des angles
        pass
    # curseur + tirette
    import cad
    sx = bx0+58; zy = float(hB(np.array(sx), np.array(B["zip_c"])))+1.6+dz9; tilt = -math.atan2(float(hB(np.array(sx), np.array(B["y1"]))-hB(np.array(sx), np.array(B["y2"]))), 16)
    import cadquery as cq
    imp(cq.Workplane("XY").box(11, 9, 3).edges("|Z").fillet(2.5).edges(">Z").fillet(1), m["P"], "slider", (sx, B["zip_c"], zy+1), (tilt, 0, 0))
    imp(cad.zip_pull(), m["P"], "RS-32", (sx+20, B["zip_c"]-1, zy+2.4+(z(6.6)-z(5.2) if lv(1) else 0)), (tilt, 0, 0)); A["RS-32"] = (sx+32, B["zip_c"], zy+5+(z(6.6)-z(5.2) if lv(1) else 0))
    zb = lambda x, y: gz(x, y)+1.5+(z(4.4) if lv(1) else 0)
    Q = ubind("RS-28", bx0, by0, bx0+bw, W-BIND, zb, m); stitches("s28", [Q], m["S"]); A["RS-28"] = (bx0+bw-6, by0+40, z(4.4)+3)
    lc = LOGO_POCKET; logo(lc[2], m["LI"], lambda x, y: (lc[0]+x, lc[1]+y, float(hB(np.array(lc[0]+x), np.array(lc[1]+y)))+.6+dz)); A["RS-30"] = (lc[0]+30, lc[1], dz+52*fill)
    # --- accessoires
    dx0, dy0, dw = D["x"], D["y"], D["w"]; hD = lambda x, y: gz(x, y)+1.1+zD(x, y, max(fill, .15) if fill < 1 else 1)
    if lv(1): sheet("RS-10", dx0, dy0, dw, W-dy0, z(3), m["D"], 60, 60, thick=.4); A["RS-10"] = (dx0+dw-20, dy0+90, z(3)+2)
    sheet("RS-11", dx0+3, dy0+3, dw-6, D["open_y"]-dy0-3, z(4), m["D"], 300, 200, zf=hD, thick=.3); A["RS-11"] = (dx0+52, 505, z(4)+15)
    A["D1"] = (dx0+50, 500, 16); A["D2"] = (dx0+SA+92+31, 500, 18); A["D3"] = (dx0+SA+92+62+31, 500, 16)
    xx = dx0+SA; st = []
    for c in D["comps"][:2]: xx += c; st += [line3(xx-1.2, dy0+14, xx-1.2, D["open_y"]-4, 1.6+z(4)), line3(xx+1.2, dy0+14, xx+1.2, D["open_y"]-4, 1.6+z(4))]
    st.append(line3(dx0+16, D["open_y"]-18, dx0+dw-16, D["open_y"]-18, .5+z(4), hD, 90)); stitches("s11", st, m["S"])
    xx = dx0+SA
    for c, l_ in zip(D["comps"], (70, 45, 45)): sheet("RS-14", xx+c/2-l_/2, D["velcro_y"][0], l_, 20, .9+(z(4.8) if lv(1) else 0), m["H"], 40, 12, zf=hD, thick=.9); xx += c
    A["RS-14"] = (dx0+50, 600, z(4.8)+15)
    zdb = lambda x, y: gz(x, y)+1.4+(z(4.4) if lv(1) else 0)
    stitches("s28d", [ubind("RS-28d", dx0, dy0, dx0+dw, W-BIND, zdb, m)], m["S"])
    fy = D["flap_y"]
    if flap_open:      # rabat relevé vers l'arrière
        def ffn(U, V):
            t = V*75; x = dx0+2+(dw-4)*U; y = W-10+np.where(t < 12, 0, 0)+t*.86; zz = 3+20*np.sin(np.clip(t/75, 0, 1)*math.pi*.72)+.8*fbm(x, t, 60, 41); return x, y, zz, x, t
        grid("RS-12", ffn, 120, 40, m["D"], .4)
        def vfn(U, V): x, y, zz, a, b = ffn((U*200+18)/(dw-4), (45+V*20)/75); return x, y, zz+1, a, b
        grid("RS-13", vfn, 80, 8, m["H"], .8); A["RS-12"] = (dx0+dw-20, W+32, 24); A["RS-13"] = (dx0+170, W+37, 24)
        P = np.stack(ffn(np.linspace(0, 1, 60), np.ones(60))[:3], -1); sweep("fb", P, (0, 1, .2), flat_prof(12, 1.6), m["T"])
        # longe porte-clés + mousqueton + clés
        kx = dx0+SA+D["comps"][0]+31
        P = smooth_path([(kx, W-8, 4), (kx, 632, 20), (kx+2, 612, 24), (kx+3, 590, 22)], 40); sweep("RS-15", P, (1, 0, 0), flat_prof(12, 1.2), m["T"]); A["RS-15"] = (kx, 628, 21)
        imp(cad.hook_env(), m["P"], "RS-16", (kx+3, 570, 20), (.1, 0, 0)); A["RS-16"] = (kx+3, 566, 24)
        metal = material("key", "#C2C5C8", "plain", rough=.25, bump=.02); metal.node_tree.nodes["Principled BSDF"].inputs["Metallic"].default_value = 1
        key = cq.Workplane("XY").circle(11).extrude(2).union(cq.Workplane("XY").rect(7, 30).extrude(2).translate((0, -24, 0))).cut(cq.Workplane("XY").circle(3.4).extrude(2).translate((0, 5, 0)))
        for k, a in enumerate((.35, -.3)): imp(key, metal, "key", (kx+4+k*3, 545, 21.5+2.2*k), (0, 0, a))
        t = bpy.ops.mesh.primitive_torus_add; t(major_radius=.009, minor_radius=.0008, location=(( kx+3)*S, 552*S, .024)); bpy.context.object.data.materials.append(metal)
    else:
        def hf(x, y):
            base = np.max([hD(x+a, np.minimum(y+b, D["open_y"]-2)) for a in (-9, 0, 9) for b in (-6, 0, 6)], 0)
            t = np.clip((W-BIND-y)/26, 0, 1); return gz(x, y)+2+(base-gz(x, y)+1.0)*t**.6
        dzf = z(6) if lv(1) else 0
        sheet("RS-12", dx0, fy+4, dw, W-BIND-fy, dzf, m["D"], 200, 60, zf=hf, thick=.4); A["RS-12"] = (dx0+190, 612, dzf+18)
        P = line3(dx0, fy+6, dx0+dw, fy+6, .8+dzf, hf, 90); sweep("fb", P, (0, 1, 0), flat_prof(12.5, 1.7), m["T"]); stitches("sfb", [line3(dx0+3, fy+10, dx0+dw-3, fy+10, 1.9+dzf, hf, 90), line3(dx0+3, W-BIND-4, dx0+dw-3, W-BIND-4, .6+dzf, hf, 90)], m["S"])
        if lv(1): sheet("RS-13", dx0+20, D["velcro_y"][0], 200, 20, z(5.4), m["H"], 60, 8, zf=hf, thick=.9); A["RS-13"] = (dx0+120, 600, z(5.4)+15)
    if phone:
        g = material("glass", "#08090B", "plain", rough=.08, bump=0); c = cq.Workplane("XY").box(PHONE[1]-4, PHONE[0]-6, 7.2).edges("|Z").fillet(10)
        imp(c, g, "phone", (dx0+SA+46, 597, 8.4), (0, 0, 0))
    # --- sac humide
    if wet:
        dzc = z(5)
        n = C["use_h"]
        def wfn(U, V): x, y, zz = wet_pt(V*n, U); return x, y, zz+1.5+dzc, U*480, V*n
        grid("RS-17", wfn, 320, 260, m["C"]); A["RS-17"] = (C["xc"]-10, C["y_base"]+110, dzc+94)
        def cap(U, V): x, y, zz = wet_pt(0*V, U); cx, cz = C["xc"], C["fh"]/2; k = 1-V; bul = -9*np.sqrt(np.clip(1-k*k, 0, 1)); return cx+(x-cx)*k, y+bul+1.2*fbm(x, zz, 50, 5)*V, cz+(zz-cz)*k+1.5+dzc, x*k, zz*k
        grid("cap", cap, 320, 20, m["C"])
        for f0 in (0, .5):      # marge soudée latérale
            s = np.linspace(40, n-C["neck"]+14, 90); x, y, zz = wet_pt(s, 0*s+f0); sg = 1 if f0 == 0 else -1; P = np.stack([x+sg*3.5, y, zz+1.5+dzc], -1)
            sweep("weld", P, (1, 0, .15), flat_prof(9, .7), m["C"])
        # embouchure enroulée
        a = np.linspace(-1, 1, 80)*.8*math.pi-math.pi/2; R0 = ARC_R; yr = C["y_base"]+n
        P = np.stack([C["xc"]+R0*np.cos(a), yr+7+0*a, R0+9.5+R0*np.sin(a)+dzc], -1); wob = .8*np.sin(np.arange(80)*.55)
        P[:, 2] += wob*.4
        el = [(12.5*math.cos(t)*(1+.05*math.sin(3*t)), 6.2*math.sin(t)) for t in np.linspace(0, 2*math.pi, 28, endpoint=False)]
        sweep("roll", P, (0, 1, 0), el, m["C"])
        dw_ = (z(6.4)-z(5)) if lv(1) else 0
        # sangle d'embouchure : apparaît au bout du rouleau, fermée par RS-23 en haut
        a2 = np.linspace(.8*math.pi-.35, math.pi-.16, 22)-math.pi/2
        for sg in (1, -1):
            aa = a2 if sg > 0 else -math.pi-a2; Rw = R0+2+2*np.clip((a2+math.pi/2-.8*math.pi)/.4, 0, 1); P = np.stack([C["xc"]+Rw*np.cos(aa), yr+7+0*aa, R0+9.5+Rw*np.sin(aa)+dzc+dw_*0], -1); sweep("RS-18", P, (0, 1, 0), flat_prof(20, 2.0), m["T"])
        top = 2*R0+9.5+dzc
        imp(cad.buckle_env(), m["P"], "RS-23", (C["xc"]-10.5, yr+7, top+3), (0, 0, math.pi/2)); A["RS-23"] = (C["xc"], yr+7, top+4)
        a = -math.pi/2+.8*math.pi-.2; A["RS-18"] = (C["xc"]-R0*math.cos(a), yr+7, R0+9+R0*math.sin(a)+dzc)
        if lv(1):
            P = np.stack([np.linspace(C["xc"]-120, C["xc"]+120, 30), 0*np.zeros(30)+yr+60, 0*np.zeros(30)+z(5.8)], -1); sweep("RS-19", P, (0, 1, 0), flat_prof(20, 1.2), m["T"]); A["RS-19"] = (C["xc"]+100, yr+60, z(5.8))
        # passants latéraux + mousquetons + pattes
        for i, (tx, f0, sg) in enumerate(zip(TAB_X, (.5, 0), (-1, 1))):
            x, y, zz = [float(q) for q in wet_pt(C["loop_h"], f0)]; zz += 1.5+dzc
            t = np.linspace(-.2, math.pi+.2, 20); P = np.stack([x+sg*(3+15*np.sin(t)), 0*t+C["loop_y"], zz+6*np.cos(t)], -1); sweep("RS-20", P, (0, 1, 0), flat_prof(25, 1.0), m["T"])
            hx = x+sg*13; dk = (z(2)-z(5)) if lv(1) else 0
            o = imp(cad.hook_env(), m["P"], "RS-16", (hx, C["loop_y"]+17, zz-7+dk), (-.42, 0, 0))
            zt = zz-15+dk
            y1 = C["loop_y"]+37
            if lv(1): P = line3(tx, y1, tx, W-2, z(1)+1, n=30)
            else: P = smooth_path([(tx, W-6, 2.6), (tx, W-34, 3.2), (tx+(hx-tx)*.4, y1+24, 8+(zt-8)*.35), (hx, y1, zt+2)], 50)
            sweep("RS-21", P, (1, 0, 0), flat_prof(20, 1.4), m["T"])
            if i == 0: A["RS-21"] = tuple(P[len(P)//2]); A["RS-16"] = (hx, C["loop_y"]+17, zz-3+dk); A["RS-20"] = (x+sg*16, C["loop_y"]-8, zz)
    elif lv(1) == 0:
        for tx in TAB_X: sweep("RS-21", line3(tx, W-TAB_FREE-20, tx, W-4, 2.2, n=30), (1, 0, 0), flat_prof(20, 1.4), m["T"]); imp(cad.hook_env(), m["P"], "RS-16", (tx, W-TAB_FREE-40, 2.5))
    # --- sangles, poignée
    if straps:
        for i, x in enumerate(STRAP_X):
            y = np.linspace(W-STRAP_ANCH if lv(1) else W-2, W+STRAP_L-STRAP_ANCH, 70); q = np.clip((y-W)/300, 0, 1); zz = 1.2+z(-1)*1+(0 if lv(1) else 1)*5*np.sin(q*5)**2*q+(0 if lv(1) else 0)
            P = np.stack([x+7*np.sin(q*3+i)*q, y, zz], -1); sweep("RS-22", P, (1, 0, 0), flat_prof(20, 1.4), m["T"])
            j = y > W+STRAP_L-STRAP_ANCH-280; H = P[j].copy(); H[:, 2] += 1.3+(0 if not lv(1) else z(-1)*.55); 
            sweep("RS-24", H[:-14], (1, 0, 0), flat_prof(18, 1.2), m["H"]); sweep("RS-24h", H[-13:], (1, 0, 0), flat_prof(18, 1.2), m["T"])
        A["RS-22"] = (STRAP_X[0], W+30, z(-1)+3); A["RS-24"] = (STRAP_X[1], W+160, z(-1)*1.55+4)
        h0, h1 = HANDLE_X; c = (h0+h1)/2; dzh = z(-1)
        P = smooth_path([(h0, W-20 if lv(1) else W-2, 1), (h0, W+16, 2.5), (h0+16, W+52, 16), (c, W+72, 24), (h1-16, W+52, 16), (h1, W+16, 2.5), (h1, W-20 if lv(1) else W-2, 1)], 110); P[:, 2] += dzh
        t = np.linspace(-1, 1, len(P)); k = np.clip(1.25-np.abs(t)*1.35, 0, 1)[:, None]; k = k*k*(3-2*k); sg = np.sign(t)[:, None]
        Wd = (1-k)*np.array([[1., 0, 0]])*np.where(sg < 0, 1, -1)+k*np.array([[0, .55, -.83]])*-1; sweep("RS-26", P, Wd, flat_prof(20, 1.5), m["T"]); A["RS-26"] = (c, W+72, 24+dzh)
        for x in STRAP_X:
            if lv(1): sweep("RS-25", np.stack([np.linspace(x-30, x+30, 12), np.full(12, PASS_Y), np.full(12, z(-1))], -1), (0, 1, 0), flat_prof(20, 1.2), m["T"])
        A["RS-25"] = (STRAP_X[1]+15, PASS_Y, z(-1))
        if lv(1): 
            for y in (by0+10,): sweep("RS-29", np.stack([np.linspace(bx0, bx0+bw, 20), np.full(20, y), np.full(20, z(-2.2))], -1), (0, 1, 0), flat_prof(20, .6), material("tape", "#9FB4C4", "plain", rough=.3))
            A["RS-29"] = (bx0+30, by0+10, z(-2.2))
    return m

# ------------------------------------------------------------------ face sol (tapis retourné)
def underside(v="V01", pitch=.9):
    m = mats(v, pitch); mir = lambda x: L-x; g0 = lambda x, y: gz(mir(x), y)
    def bfn(U, V): y = W*V; a, b = xr(y); x = a+(b-a)*U; return x, y, g0(x, y), x, y
    grid("RS-01", bfn, 420, 340, m["M1"], thick=.5); ANCH["RS-01"] = (150, 560, 2)
    for i, g in enumerate(GRIP): sheet("RS-03", L-g[0]-g[2], g[1], g[2], g[3], 1.2, m["G"], 260, 20, zf=g0, thick=.9); stitches("s", [line3(24, g[1]+4, 776, g[1]+4, 1.6, g0), line3(24, g[1]+g[3]-4, 776, g[1]+g[3]-4, 1.6, g0)], m["S"])
    ANCH["RS-03"] = (640, 245, 3)
    p = perimeter(); P = np.c_[p, g0(p[:, 0], p[:, 1])+.45]; _, T = frames(P, True); In = np.stack([-T[:, 1], T[:, 0], 0*T[:, 0]], -1)
    sweep("RS-27", P, In, bind_profile(-.9, .9), m["T"], True); Q = P+In*10.4; Q[:, 2] += 1.45; stitches("s27", [np.vstack([Q, Q[:1]])], m["S"]); ANCH["RS-27"] = (5, 330, 2)
    for i, sx in enumerate(STRAP_X):
        x = mir(sx); t = np.linspace(-30, 30, 40); z = 1.4+2.6*np.clip(1-(t/16)**2, 0, 1); P = np.stack([x+t, 0*t+PASS_Y, g0(x+t, 0*t+PASS_Y)+z], -1); sweep("RS-25", P, (0, 1, 0), flat_prof(20, 1.3), m["T"])
        for s in (-1, 1): stitches("b", [line3(x+s*20, PASS_Y-8, x+s*20, PASS_Y+8, 2.4, g0), line3(x+s*27, PASS_Y-8, x+s*27, PASS_Y+8, 2.4, g0)], m["S"], 1.6, 1.3)
        y = np.linspace(W-STRAP_ANCH, W+300, 70); q = np.clip((y-W)/300, 0, 1); P = np.stack([x+6*np.sin(q*3+i)*q, y, np.where(y < W, g0(0*y+x, np.minimum(y, W))+1.6, 2.5+4*np.sin(q*5)**2*q)], -1); sweep("RS-22", P, (1, 0, 0), flat_prof(20, 1.4), m["T"])
        bxs(m, x, W-STRAP_ANCH/2, g0)
    ANCH["RS-25"] = (mir(STRAP_X[0]), PASS_Y, 5); ANCH["RS-22"] = (mir(STRAP_X[0]), W-28, 3)
    h0, h1 = sorted(mir(h) for h in HANDLE_X); c = (h0+h1)/2
    P = smooth_path([(h0, W-40, 2.4), (h0, W-10, 2.6), (h0, W+16, 3), (h0+16, W+52, 16), (c, W+72, 24), (h1-16, W+52, 16), (h1, W+16, 3), (h1, W-10, 2.6), (h1, W-40, 2.4)], 130)
    t = np.linspace(-1, 1, len(P)); k = np.clip(1.2-np.abs(t)*1.8, 0, 1)[:, None]; k = k*k*(3-2*k); Wd = (1-k)*np.array([[1., 0, 0]])*np.where(t[:, None] < 0, 1, -1)-k*np.array([[0, .55, -.83]]); sweep("RS-26", P, Wd, flat_prof(20, 1.5), m["T"]); ANCH["RS-26"] = (c, W+72, 24)
    for h in (h0, h1): bxs(m, h, W-20, g0)
    lx, ly, lw = LOGO_EXT; logo(lw, m["LO"], lambda x, y: (mir(lx)+x, ly+y, float(g0(np.array(mir(lx)+x), np.array(ly+y)))+.7)); ANCH["RS-30"] = (mir(lx)-40, ly, 2)

def bxs(m, x, y, zf):
    """couture en X-box 15 x 30"""
    a, b, c, d = (x-7, y-14), (x+7, y-14), (x+7, y+14), (x-7, y+14)
    stitches("xb", [line3(*p, *q, 2.6, zf) for p, q in ((a, b), (b, c), (c, d), (d, a), (a, c), (b, d))], m["S"], 2.8, 2.0)

# ------------------------------------------------------------------ station pliée
def folded(v="V01", pitch=.8, dx=0, dy=0, stand=False):
    m = mats(v, pitch); p1, p2, p3, p4 = FOLD["t3"]; f1, f2, f3, f4 = FOLD["flat"]; Xo = FOLD["X"]; T = FOLD["T"]
    z4, z2, z1, z3 = p4/2, p4+p2/2, p4+p2+p1/2, p4+p2+p1+p3/2; ys = f4-f3; ye = ys+f2
    P, th = [], []
    def seg(ya, yb, z, t, n=40):
        for y in np.linspace(ya, yb, n): P.append((y, z)); th.append(t)
    def bend(yc, za, zb, ta, tb, sg, n=26):
        r = (zb-za)/2; ex = min(abs(r), 13)/abs(r)
        for a in np.linspace(0, math.pi, n)[1:-1]: P.append((yc+sg*abs(r)*ex*math.sin(a), (za+zb)/2-r*math.cos(a))); th.append(ta+(tb-ta)*a/math.pi)
    seg(0, f4, z4, p4); bend(f4, z4, z3, p4, p3, 1); seg(f4, ys, z3, p3); bend(ys, z3, z2, p3, p2, -1); seg(ys, ye, z2, p2); bend(ye, z2, z1, p2, p1, 1); seg(ye, max(ye-f1, ys), z1, p1)
    P = np.array(P); th = np.array(th); n = len(P); Tn = np.gradient(P, axis=0); Tn /= np.linalg.norm(Tn, axis=1, keepdims=True); Nn = np.stack([-Tn[:, 1], Tn[:, 0]], -1)
    # profil transversal (X, normale) : 3 plis superposés, flancs arrondis
    prof = []; k = 14
    xs = np.concatenate([[0], np.linspace(4, Xo-4, 120), [Xo]])
    top = [(x, .5) for x in np.linspace(5, Xo-5, 130)]
    def side(sg):
        out = []
        for j in range(3):
            c = .5-(j+.5)/3
            for a in np.linspace(math.pi/2, -math.pi/2, k): out.append((3.2*math.cos(a)*1.0, c+math.sin(a)/6*.97))
        return out
    prof = [(x, n_) for x, n_ in top]+[(Xo-3.2+a-(1.2 if abs(b) < .17 else 0), b) for a, b in side(1)]+[(x, -.5) for x in np.linspace(Xo-5, 5, 130)]+[(3.2-a+(1.2 if abs(b) < .17 else 0), b) for a, b in side(-1)[::-1]]
    pr = np.array(prof); mm = len(pr); X = np.repeat(pr[None, :, 0], n, 0); N_ = pr[None, :, 1]*(th[:, None]-.35)*np.clip(.7+(np.arange(n)[:, None]-3)*.12, .7, 1)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; Sx = np.repeat(s[:, None], mm, 1)
    soft = 1-.10*np.abs((X-Xo/2)/(Xo/2))**4
    Y = P[:, None, 0]+Nn[:, None, 0]*N_; Z = P[:, None, 1]+Nn[:, None, 1]*N_
    out = np.where(np.abs(pr[None, :, 1]) > .45, 1, 0)
    Z = Z*soft+T*.0+out*(.55*fbm(X, Sx, 130, 51)+.35*fbm(X, Sx, 45, 52, 3))*np.clip(Z/8, 0, 1)
    fz = lambda x, y: T*(1-.10*abs((x-Xo/2)/(Xo/2))**4)-.2+.55*0
    F = []; idx = np.arange(n*mm).reshape(n, mm)
    for i in range(n-1): 
        a = idx[i]; b = idx[i+1]; F += np.stack([a, np.roll(a, -1), np.roll(b, -1), b], -1).tolist()
    V = np.stack([X, Y, Z], -1).reshape(-1, 3); V[:, 2] = np.maximum(V[:, 2], .1)
    mesh("pack", V, F, np.stack([X, Sx], -1).reshape(-1, 2), m["M1"]); ANCH["RS-01"] = (Xo*.8, f4*.62, T)
    zt = lambda x, y: np.interp(np.asarray(y, float), [ys-12, ys-6, ys, ys+4, 400], [T*.7, T*.9, T, T, T])*(1-.10*np.abs((np.asarray(x, float)-Xo/2)/(Xo/2))**4)+.4
    # tranche arrière : 3 épaisseurs bordées
    for j in range(3):
        zc = p4*(.5+j)/3; P_ = np.stack([np.linspace(6, Xo-6, 60), np.full(60, 2.5), zc*(1-.10*np.abs(np.linspace(-1, 1, 60))**4)+.25*np.sin(np.linspace(0, 9, 60)+j)], -1); sweep("RS-27", P_, (0, 1, 0), [(-3.2, 0), (-2.8, .85), (-1.6, 1.05), (9, 1.05), (9, -1.05), (-1.6, -1.05), (-2.8, -.85)], m["T"])
    ANCH["RS-27"] = (Xo*.06+8, 0, p4*.5)
    x0 = -((FX[1]-FX[0])-Xo)/2
    ylo = ys-14        # bombé avant
    for i, sx in enumerate(STRAP_X):
        x = sx-FX[0]+x0; w = 20; pt = PASS_Y-FY[1]+ys-6
        q = smooth_path([(x, 46, -1), (x, 10, -1.1), (x, -4, -.9), (x, -7.5, 2.5), (x, -6, p4+2), (x, min(ylo-2.5, 4), T*.5), (x, ylo-1, T*.86), (x, ys+4, T+.9), (x, ys+45, T+1.3), (x, pt, T+1.6), (x, pt+7, T+2.6), (x, pt+3, T+4.2), (x, pt-12, T+4.1), (x, ys+45, T+3.2), (x, ys+6, T+2.9), (x, ylo-3.6, T*.86+1), (x, ylo-5.6, T*.62)], 200)
        sweep("RS-22", q, (1, 0, 0), flat_prof(20, 1.5), m["T"])
        t = np.linspace(-30, 30, 40); P_ = np.stack([x+t, 0*t+pt, T+1.0+4.8*np.clip(1-(t/19)**4, 0, 1)], -1); sweep("RS-25", P_, (0, 1, 0), flat_prof(20, 1.3), m["T"])
        for s_ in (-1, 1): stitches("b", [np.array([(x+s_*24, y, T+1.9+.9) for y in np.linspace(pt-8, pt+8, 12)]), np.array([(x+s_*28, y, T+1.9) for y in np.linspace(pt-8, pt+8, 12)])], m["S"], 1.6, 1.3)
        if i == 0: ANCH["RS-22"] = (x, ys+40, T+4); ANCH["RS-25"] = (x+24, pt, T+3)
    ANCH["RS-24"] = (STRAP_X[1]-FX[0]+x0, ylo-4, T*.8)
    hx = [h-FX[0]+x0 for h in HANDLE_X]; c = sum(hx)/2
    P_ = smooth_path([(hx[0], 30, -1.2), (hx[0], 4, -1.2), (hx[0], -14, 0), (hx[0]+14, -48, 9), (c, -68, 15), (hx[1]-14, -48, 9), (hx[1], -14, 0), (hx[1], 4, -1.2), (hx[1], 30, -1.2)], 130)
    t = np.linspace(-1, 1, len(P_)); k = np.clip(1.2-np.abs(t)*1.8, 0, 1)[:, None]; k = k*k*(3-2*k); Wd = (1-k)*np.array([[1., 0, 0]])*np.where(t[:, None] < 0, 1, -1)+k*np.array([[0, .5, .86]]); sweep("RS-26", P_, Wd, flat_prof(20, 1.6), m["T"]); ANCH["RS-26"] = (c, -68, 16)
    lx, ly = LOGO_EXT[0]-FX[0]+x0, LOGO_EXT[1]-FY[1]+ys-6
    logo(LOGO_EXT[2], m["LO"], lambda x, y: (lx+x, ly+y, float(np.interp(0, [0, 1], [0, 1]))+T*(1-.10*abs((lx+x-Xo/2)/(Xo/2))**4)+.5)); ANCH["RS-30"] = (lx-20, ly, T+1)
    return T, ylo, f4

# ------------------------------------------------------------------ plateau et lumières
def world(img=None, strength=1, rot=0, color=None):
    w = bpy.data.worlds.new("w"); bpy.context.scene.world = w; w.use_nodes = True; N = w.node_tree.nodes; lk = w.node_tree.links.new; bg = N["Background"]
    if img:
        e = N.new("ShaderNodeTexEnvironment"); e.image = bpy.data.images.load(f"{AS}/{img}"); mp = N.new("ShaderNodeMapping"); tc = N.new("ShaderNodeTexCoord"); mp.inputs["Rotation"].default_value[2] = rot
        lk(tc.outputs["Generated"], mp.inputs[0]); lk(mp.outputs[0], e.inputs[0]); lk(e.outputs[0], bg.inputs[0])
    else: bg.inputs[0].default_value = rgb(color or "#FFFFFF")
    bg.inputs[1].default_value = strength

def area_light(loc, target, size, power, color=(1, 1, 1)):
    l = bpy.data.lights.new("a", "AREA"); l.size = size; l.energy = power; l.color = color; o = bpy.data.objects.new("a", l); bpy.context.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target)-Vector(loc)).to_track_quat("-Z", "Y").to_euler()

def studio(bg="#D9DDE0", c=(.4, .33, 0), k=1, z=-.0006):
    world(color="#F2F4F6", strength=.7)
    mt = bpy.data.materials.new("bg"); mt.use_nodes = True; b = mt.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = rgb(bg); b.inputs["Roughness"].default_value = .9
    bpy.ops.mesh.primitive_plane_add(size=40, location=(c[0], c[1], z)); bpy.context.object.data.materials.append(mt)
    area_light((c[0]-1.3*k, c[1]+1.1*k, 1.6*k), c, 1.0*k, 46*k*k); area_light((c[0]+1.7*k, c[1]-.6*k, 1.1*k), c, 1.2*k, 22*k*k); area_light((c[0]+.2*k, c[1]+2.0*k, .7*k), c, .9*k, 16*k*k)

def camera(loc, tgt, lens=60, ortho=None, fstop=None, focus=None, up=None):
    cd = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", cd); bpy.context.collection.objects.link(o); bpy.context.scene.camera = o; o.location = [v*S for v in loc]
    d = Vector([t*S for t in tgt])-o.location; o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    if up == "top": o.rotation_euler = (0, 0, 0)
    cd.lens = lens; cd.clip_start = .005; cd.clip_end = 500
    if ortho: cd.type = "ORTHO"; cd.ortho_scale = ortho*S
    if fstop: cd.dof.use_dof = True; cd.dof.aperture_fstop = fstop; cd.dof.focus_distance = (Vector([t*S for t in (focus or tgt)])-o.location).length
    return o

def shoot(name, res=(2400, 1600), spp=56, q="final", exposure=-0.34):
    sc = bpy.context.scene; r = sc.render; r.engine = "CYCLES"; sc.cycles.device = "CPU"; r.threads_mode = "FIXED"; r.threads = os.cpu_count()
    k = 1 if q == "final" else .4; r.resolution_x, r.resolution_y = int(res[0]*k), int(res[1]*k); sc.cycles.samples = spp if q == "final" else 24
    sc.cycles.use_denoising = True; sc.cycles.denoiser = "OPENIMAGEDENOISE"; sc.cycles.max_bounces = 6; sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = .02
    sc.view_settings.view_transform = "Khronos PBR Neutral"; sc.view_settings.exposure = exposure; r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGB"
    d = RD if q == "final" else RD.parent / "_draft"; d.mkdir(parents=True, exist_ok=True); r.filepath = str(d/f"{name}.png")
    from bpy_extras.object_utils import world_to_camera_view as w2c
    bpy.context.view_layer.update(); cam = sc.camera; an = {}
    for kk, p in ANCH.items():
        c = w2c(sc, cam, Vector([v*S for v in p])); an[kk] = (round(c.x, 4), round(1-c.y, 4), round(c.z, 3))
    (d/f"{name}.json").write_text(json.dumps(an)); bpy.ops.render.render(write_still=True); print("OK", name, flush=True)

def props():
    """accessoires de scène : chaussures (Khronos/Shopify, CC BY 4.0) ; gourde et serviette modélisées ici"""
    def load(f, loc, rot, h):
        before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f"{AS}/{f}"); new = [o for o in bpy.data.objects if o not in before]
        e = bpy.data.objects.new("root", None); bpy.context.collection.objects.link(e)
        for o in new:
            if o.parent is None: o.parent = e
        bpy.context.view_layer.update(); pts = [o.matrix_world @ Vector(c) for o in new if o.type == "MESH" for c in o.bound_box]
        mn = [min(p[i] for p in pts) for i in range(3)]; mx = [max(p[i] for p in pts) for i in range(3)]; k = h*S/max(mx[i]-mn[i] for i in range(3)); e.scale = (k,)*3; e.rotation_euler = (0, 0, rot); bpy.context.view_layer.update()
        pts = [o.matrix_world @ Vector(c) for o in new if o.type == "MESH" for c in o.bound_box]; mid = [(min(p[i] for p in pts)+max(p[i] for p in pts))/2 for i in range(2)]; e.location = (loc[0]*S-mid[0], loc[1]*S-mid[1], loc[2]*S-min(p[2] for p in pts))
    return load

# ------------------------------------------------------------------ vues
def v_ferme(q, v="V01", name="01_exterieur_ferme"):
    reset(); T, yl, f4 = folded(v, .9); studio(c=(.145, .07, 0), k=.6, z=-.0024, bg="#D9DDE0" if v != "V03" else "#B9C5CE"); camera((-150, -470, 330), (146, 52, 8), 62, fstop=16); shoot(name, q=q)
def v_ouvert(q, v="V01", name="02_station_ouverte", fill=1):
    reset(); open_station(v, 1.3); studio(bg="#D9DDE0" if v != "V03" else "#B9C5CE"); camera((-330, -1210, 1040), (418, 396, 0), 63, fstop=22); shoot(name, q=q)
def v_dessus(q):
    reset(); open_station("V01", 1.4); studio(); camera((400, 472, 3000), (400, 472, 0), ortho=1560, up="top"); shoot("03_vue_aerienne_90", q=q)
def v_profil(q):
    reset(); open_station("V01", 1.3); studio(); camera((3000, 440, 60), (400, 440, 60), ortho=1120); shoot("04_vue_profil", (2400, 1000), q=q)
def v_face(q):
    reset(); open_station("V01", 1.3); studio(); camera((400, -3000, 62), (400, 0, 62), ortho=960); shoot("05_vue_face", (2400, 1000), q=q)
def v_arriere(q):
    reset(); open_station("V01", 1.3); studio(); area_light((.4, 2.2, 1.1), (.4, .5, 0), 1.2, 22); camera((400, 3600, 62), (400, 0, 62), ortho=960); shoot("06_vue_arriere", (2400, 1000), q=q)
def v_eclate(q):
    reset(); open_station("V01", 1.4, lv=lambda k: 420+k*100); studio(bg="#D9DDE0"); camera((-1000, -2500, 2050), (395, 400, 625), 106); shoot("07_vue_eclatee", (2400, 2400), q=q)
def v_zA(q):
    reset(); open_station("V01", .9); studio(); camera((-60, -330, 330), (205, 262, 0), 46, fstop=9, focus=(150, 170, 0)); shoot("08A_clean_surface", q=q)
def v_zB(q):
    reset(); open_station("V01", .9); studio(); camera((190, 190, 560), (402, 530, 14), 52, fstop=13, focus=(380, 540, 40)); shoot("08B_clean_storage", q=q)
def v_zC(q):
    reset(); open_station("V01", .9); studio(); camera((980, -170, 420), (672, 450, 30), 58, fstop=11, focus=(680, 400, 80)); shoot("08C_wet_storage", q=q)
def v_zD(q):
    global DH; reset(); DH = 18.5; open_station("V01", .9, flap_open=True, phone=True); DH = D["depth"]; studio(); camera((20, 130, 400), (134, 565, 8), 55, fstop=11, focus=(130, 560, 15)); shoot("08D_accessory_storage", q=q)
def v_fix1(q):
    reset(); open_station("V01", .7); studio(); camera((452, 380, 250), (612, 578, 38), 62, fstop=10, focus=(590, 560, 35)); shoot("09A_fixation_sac_humide", q=q)
def v_fix2(q):
    reset(); folded("V01", .7); studio(c=(.145, .07, 0), k=.6, z=-.0024); camera((-70, -200, 150), (62, 28, 22), 62, fstop=10, focus=(45, 20, 30)); shoot("09B_fixation_fermeture", q=q)
def v_fix3(q):
    reset(); underside("V01", 1.3); studio(); camera((400, 472, 3000), (400, 472, 0), ortho=1560, up="top"); shoot("09C_face_sol", q=q)
def v_situ(q):
    reset(); open_station("V01", 1.2, flap_open=False)
    world("pier.hdr", 1.05, math.radians(SITU_ROT))
    m = bpy.data.materials.new("wood"); m.use_nodes = True; N = m.node_tree.nodes; lk = m.node_tree.links.new; b = N["Principled BSDF"]; tc = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (.62, .62, .62); lk(tc.outputs["Object"], mp.inputs[0])
    for f, s, cs in (("wood_d.jpg", "Base Color", "sRGB"), ("wood_r.jpg", "Roughness", "Non-Color"), ("wood_n.jpg", "Normal", "Non-Color")):
        t = N.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(f"{AS}/{f}"); t.image.colorspace_settings.name = cs; lk(mp.outputs[0], t.inputs[0])
        if s == "Normal": n = N.new("ShaderNodeNormalMap"); lk(t.outputs[0], n.inputs[1]); lk(n.outputs[0], b.inputs[s])
        else: lk(t.outputs[0], b.inputs[s])
    bpy.ops.mesh.primitive_cube_add(size=1, location=(.6, .15, -.0615)); o = bpy.context.object; o.scale = (6.5, 3.4, .12); bpy.ops.object.transform_apply(scale=True, location=False); o.data.materials.append(m)
    ld = props(); ld("shoe.glb", (-165, 150, 0), math.radians(200), 285); ld("shoe.glb", (-285, 215, 0), math.radians(188), 285)
    for mt in bpy.data.materials:      # neutralise couleurs et marquages des chaussures
        if mt.use_nodes and mt not in MATS.values() and mt is not m:
            bs = mt.node_tree.nodes.get("Principled BSDF")
            if bs and bs.inputs["Base Color"].is_linked:
                src = bs.inputs["Base Color"].links[0].from_socket; h = mt.node_tree.nodes.new("ShaderNodeHueSaturation"); h.inputs["Saturation"].default_value = .06; gm = mt.node_tree.nodes.new("ShaderNodeBrightContrast"); gm.inputs["Contrast"].default_value = -.55; gm.inputs["Bright"].default_value = .10
                mt.node_tree.links.new(src, h.inputs["Color"]); mt.node_tree.links.new(h.outputs[0], gm.inputs[0]); mt.node_tree.links.new(gm.outputs[0], bs.inputs["Base Color"])
    pr = [(0, 0), (34, 0), (36, 3), (36, 165), (33, 178), (22, 190), (21, 196), (24, 197), (24, 222), (22, 225), (0, 225)]; th = np.linspace(0, 2*math.pi, 64, endpoint=False)
    for nm, a, b_, mt in (("b1", 0, 7, material("steel", "#8FA6B8", "plain", rough=.32, bump=.04)), ("b2", 6, 11, material("cap", "#25282C", "plain", rough=.5, bump=.05))):
        pq = pr[a:b_]; V = [(975+r_*math.cos(t_), 560+r_*math.sin(t_), z_) for r_, z_ in pq for t_ in th]; n_ = 64
        mesh(nm, V, [[i*n_+j, i*n_+(j+1) % n_, (i+1)*n_+(j+1) % n_, (i+1)*n_+j] for i in range(len(pq)-1) for j in range(n_)], [(v_[0], v_[1]) for v_ in V], mt).modifiers.new("b", "BEVEL").width = .001
    tw = material("towel", "#F1F3F4", "suede", rough=1, bump=1.6, sheen=.4); t = np.linspace(0, 8.5*math.pi, 260); r = 14+t*1.75
    for k in (0,):
        P = np.stack([0*t, r*np.cos(t), r*np.sin(t)], -1)
        def tf(U, V): i = U*(len(t)-1); y = np.interp(i, np.arange(len(t)), P[:, 1]); z = np.interp(i, np.arange(len(t)), P[:, 2]); x = 330*V+3*fbm(i*3, V*300, 90, 61); return 905+x*.94+(y)*.34+20, 235+y*.94-x*.34+80, z+r.max()-2+fbm(i*3, V*300, 80, 62), i*4, V*330
        grid("towel", tf, 520, 90, tw, thick=5)
    sun = bpy.data.lights.new("s", "SUN"); sun.energy = 1.6; sun.angle = .06; sun.color = (1, .9, .78); so = bpy.data.objects.new("s", sun); bpy.context.collection.objects.link(so); so.rotation_euler = (math.radians(52), 0, math.radians(-48))
    camera((-250, -1130, 610), (400, 520, 95), 36, fstop=5.6, focus=(400, 400, 30)); shoot("10_situation_apres_seance"+os.environ.get("SFX", ""), (2700, 1700), 80, q, exposure=.45)
SITU_ROT = float(os.environ.get("SITU_ROT", 180))
VIEWS = dict(ferme=v_ferme, ouvert=v_ouvert, dessus=v_dessus, profil=v_profil, face=v_face, arriere=v_arriere, eclate=v_eclate, zA=v_zA, zB=v_zB, zC=v_zC, zD=v_zD, fix1=v_fix1, fix2=v_fix2, fix3=v_fix3, situ=v_situ,
    ferme2=lambda q: v_ferme(q, "V02", "11B_black_edition_ferme"), ferme3=lambda q: v_ferme(q, "V03", "11C_light_edition_ferme"),
    ouvert2=lambda q: v_ouvert(q, "V02", "11B_black_edition_ouverte"), ouvert3=lambda q: v_ouvert(q, "V03", "11C_light_edition_ouverte"))
if __name__ == "__main__":
    a = [x for x in sys.argv[1:] if x in VIEWS] or list(VIEWS); q = "draft" if "draft" in sys.argv else "final"
    for k in a: VIEWS[k](q)
