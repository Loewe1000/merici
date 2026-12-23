"""Modelle für Friedhof und Gruft (Crypto-Castle 3D).

Aufruf:  /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python blender/gruft.py [-- name name …]
Erzeugt assets/blender/gruft_*.glb. Koordinaten in Blender (Z oben, Vorderseite -Y); in three.js wird daraus (x, z, -y), Vorderseite also +z.
Die Materialnamen wood, wood2, wood_dark, iron, stone, stone2, stone_dark, gold, wax, earth, rune kennt engine.js; alle anderen behalten ihre Farbe.
"""
import bpy, bmesh, math, os, random, sys
from mathutils import Vector, Matrix, noise

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'blender')
TAU = math.tau; sin, cos, pi = math.sin, math.cos, math.pi
rnd = random.Random(5)

def lin(h):
    c = [(h >> 16) & 255, (h >> 8) & 255, h & 255]
    return tuple(((v / 255) / 12.92) if v / 255 <= 0.04045 else (((v / 255 + 0.055) / 1.055) ** 2.4) for v in c)
PAL = dict(wood=0x6f5236, wood2=0x5b432c, wood_dark=0x402d1d, iron=0x3d4048, stone=0x8d8f90, stone2=0x777a7d, stone_dark=0x585a5d, gold=0xd2a144, wax=0xe6dabd, earth=0x3d3022, rune=0x58c4ea,
    marmor=0x9aa3ad, marmor2=0x7c8691, basalt=0x3a3f4a, laub=0x3c5a4a, laub2=0x587862, rinde=0x3a3230, rinde2=0x564a44, papier=0xd9c9a0, papier2=0xc2ae82, tinte=0x1a2140, rot=0x8f1f1c, siegel=0x7a1512, violett=0x57307a, violett2=0x3d2160, blau=0x26407c, blau2=0x182a58, gruen=0x2f5a40,
    leder=0x5a3420, leder2=0x3a241a, messing=0xa8823c, feder=0xe4e2da, schwarz=0x0c0c10, wachs2=0xb39f78, silber=0x9aa0ac, seele=0x5aaae0)
_m = {}
def M(n):
    if n not in _m:
        m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes.get('Principled BSDF'); b.inputs['Base Color'].default_value = (*lin(PAL[n]), 1); b.inputs['Roughness'].default_value = 0.85; _m[n] = m
    return _m[n]

def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for b in list(bpy.data.meshes): bpy.data.meshes.remove(b)
    rnd.seed(5)

def obj(verts, faces, mat, mx=None):
    me = bpy.data.meshes.new('t'); me.from_pydata([tuple(v) for v in verts], [], faces); me.materials.append(M(mat)); me.update()
    o = bpy.data.objects.new('t', me); bpy.context.collection.objects.link(o)
    if mx is not None: me.transform(mx)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    return o

def T(x=0, y=0, z=0, rx=0, ry=0, rz=0, s=1): return Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ (Matrix.Scale(s, 4) if not isinstance(s, tuple) else Matrix.Diagonal((*s, 1)))

def loft(rings, mat, mx=None, cap=True, closed=True):
    """Ringe gleicher Punktzahl verbinden"""
    n = len(rings[0]); v = [p for r in rings for p in r]; f = []
    for k in range(len(rings) - 1):
        for i in range(n if closed else n - 1):
            j = (i + 1) % n; f.append((k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i))
    if cap: f += [tuple(range(n))[::-1], tuple(range((len(rings) - 1) * n, len(rings) * n))]
    return obj(v, f, mat, mx)

def lathe(prof, n, mat, mx=None, sx=1, sy=1, off=0, cap=True):
    return loft([[(cos(TAU * (i + off) / n) * r * sx, sin(TAU * (i + off) / n) * r * sy, z) for i in range(n)] for r, z in prof], mat, mx, cap)

def tube(path, rad, n, mat, mx=None, flat=1.0, cap=True, tw=0):
    """Rohr entlang eines Pfades; flat staucht den Querschnitt"""
    P = [Vector(p) for p in path]; R = rad if isinstance(rad, (list, tuple)) else [rad] * len(P); rings = []; side = None
    for i, p in enumerate(P):
        d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        if side is None: side = d.cross(Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((0, 1, 0))).normalized()
        side = (side - d * side.dot(d)).normalized(); up = side.cross(d)
        rings.append([p + side * cos(TAU * k / n + tw * i) * R[i] + up * sin(TAU * k / n + tw * i) * R[i] * flat for k in range(n)])
    return loft(rings, mat, mx, cap)

def box(w, d, h, mat, x=0, y=0, z=0, rx=0, ry=0, rz=0, bev=0.02, top=None, mx=None):
    """Quader mit gefasten Kanten; z = Unterkante; top = (w, d) oben"""
    tw, td = top or (w, d); X, Y = w / 2, d / 2
    v = [(-X, -Y, 0), (X, -Y, 0), (X, Y, 0), (-X, Y, 0), (-tw / 2, -td / 2, h), (tw / 2, -td / 2, h), (tw / 2, td / 2, h), (-tw / 2, td / 2, h)]
    m = T(x, y, z, rx, ry, rz); o = obj(v, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], mat, (mx @ m) if mx else m)
    b = min(bev, w / 4, d / 4, h / 4)
    if b > 0.001: bevel(o, b)
    return o

def bevel(o, w, seg=1):
    bm = bmesh.new(); bm.from_mesh(o.data); e = [q for q in bm.edges if q.is_boundary is False and q.calc_face_angle(0) > 0.5]
    bmesh.ops.bevel(bm, geom=e, offset=w, segments=seg, affect='EDGES', profile=0.6, clamp_overlap=True); bm.to_mesh(o.data); bm.free(); return o

def ball(r, mat, x=0, y=0, z=0, s=(1, 1, 1), sub=1, mx=None):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r); me = bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); me.materials.append(M(mat)); me.transform((mx or Matrix()) @ T(x, y, z, s=s)); o = bpy.data.objects.new('t', me); bpy.context.collection.objects.link(o); return o

def extr(pts, d, mat, mx=None, bev=0.0):
    """Umriss (x, z) in der Ebene y = ±d/2"""
    n = len(pts); v = [(x, -d / 2, z) for x, z in pts] + [(x, d / 2, z) for x, z in pts]
    o = obj(v, [tuple(range(n)), tuple(range(n, 2 * n))[::-1]] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], mat, None)
    if bev: bevel(o, bev)
    if mx is not None: o.data.transform(mx)
    return o

def join(objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); return bpy.context.view_layer.objects.active

def sculpt(objs, tris, voxel=0.025, smooth=3, mat='marmor'):
    """Einzelteile zu einer Skulptur verschmelzen und auf wenige Dreiecke vereinfachen"""
    o = join(objs); bpy.context.view_layer.objects.active = o
    m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel; bpy.ops.object.modifier_apply(modifier='r')
    if smooth: m = o.modifiers.new('s', 'SMOOTH'); m.iterations = smooth; m.factor = 0.5; bpy.ops.object.modifier_apply(modifier='s')
    n = sum(len(p.vertices) - 2 for p in o.data.polygons); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris / n); bpy.ops.object.modifier_apply(modifier='d')
    o.data.materials.clear(); o.data.materials.append(M(mat))
    for p in o.data.polygons: p.material_index = 0
    return o

def export(name):
    obs = [o for o in bpy.data.objects if o.type == 'MESH']; t = sum(len(p.vertices) - 2 for o in obs for p in o.data.polygons)
    by = {}
    for o in obs: by.setdefault(o.data.materials[0].name, []).append(o)
    for k, l in by.items(): join(l)
    for o in bpy.data.objects:
        for p in o.data.polygons: p.use_smooth = False
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'gruft_' + name + '.glb'), export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_texcoords=False)
    b = [min(v.co[k] for o in bpy.data.objects for v in o.data.vertices) for k in range(3)], [max(v.co[k] for o in bpy.data.objects for v in o.data.vertices) for k in range(3)]
    print(f'MODELL {name}: {t} Dreiecke, x {b[0][0]:.2f}…{b[1][0]:.2f}  y {b[0][1]:.2f}…{b[1][1]:.2f}  z {b[0][2]:.2f}…{b[1][2]:.2f}')

# ---------------------------------------------------------------- Schlüssel (liegt in der Ebene, Bart zeigt nach -z, Reide oben)
def key(mx, mat='gold', L=1.0, n=6):
    r = 0.035 * L; tube([(0, 0, 0), (0, 0, -0.35 * L), (0, 0, -0.72 * L)], [r, r * 0.85, r * 0.85], n, mat, mx)
    for z, q in ((-0.03, 1.7), (-0.1, 1.35)): lathe([(r * 1.05, z * L - 0.018 * L), (r * q, z * L), (r * 1.05, z * L + 0.018 * L)], n, mat, mx)
    for a in range(3):  # Kleeblatt-Reide
        w = pi / 2 + (a - 1) * 1.9; c = Vector((cos(w) * 0.115 * L, 0, 0.12 * L + sin(w) * 0.115 * L)); tube([c + Vector((cos(TAU * i / 8) * 0.075 * L, 0, sin(TAU * i / 8) * 0.075 * L)) for i in range(9)], r * 0.72, 4, mat, mx, cap=False)
    for z, l in ((-0.68, 0.17), (-0.56, 0.12)): box(l * L, r * 1.1, 0.055 * L, mat, x=l * L / 2, z=z * L, bev=0, mx=mx)

# ---------------------------------------------------------------- Trauernder Engel mit Schlüssel
def engel():
    clear()
    for w, h, z, m in ((1.15, 0.2, 0, 'stone_dark'), (0.92, 0.12, 0.2, 'stone2'), (0.76, 0.52, 0.32, 'stone'), (0.9, 0.12, 0.84, 'stone2')): box(w, w * 0.92, h, m, z=z, bev=0.035)
    extr([(-0.24, 0.42), (0.24, 0.42), (0.24, 0.66), (0.14, 0.75), (0, 0.79), (-0.14, 0.75), (-0.24, 0.66)], 0.05, 'marmor', T(0, -0.36, 0), 0.012)
    z0 = 0.96; n = 40; rings = []
    prof = [(0, .40, .36), (.05, .385, .345), (.25, .30, .27), (.55, .245, .215), (.82, .20, .165), (.95, .165, .125), (1.08, .185, .13), (1.22, .215, .135), (1.32, .20, .12), (1.38, .12, .10), (1.44, .068, .068)]
    for z, a, b in prof:
        fold = max(0, 1 - z / 0.95) * 0.16; rings.append([(cos(TAU * i / n) * a * (1 + fold * sin(9 * TAU * i / n + z * 2.2)), sin(TAU * i / n) * b * (1 + fold * sin(9 * TAU * i / n + z * 2.2)) + 0.03 * z, z0 + z) for i in range(n)])
    L = [loft(rings, 'marmor')]
    H = T(0, -0.05, z0 + 1.56, rx=0.42)  # geneigter Kopf mit Kapuze
    L.append(ball(0.115, 'marmor', s=(0.86, 1.0, 1.18), sub=3, mx=H)); L.append(ball(0.018, 'marmor', y=-0.115, z=-0.02, s=(0.8, 1.2, 1.7), sub=1, mx=H))
    hood = [[(cos(a) * r * 1.0, y + 0.02 * abs(cos(a)), sin(a) * r * 1.22 + 0.01) for a in [-0.62 + (pi + 1.24) * i / 15 for i in range(16)]] for y, r in ((-0.10, .128), (-0.115, .15), (-0.02, .165), (0.08, .15), (0.15, .09), (0.18, .02))]
    L.append(loft(hood, 'marmor', H, cap=True)); L.append(tube([(0, 0.13, z0 + 1.62), (0, 0.17, z0 + 1.4), (0, 0.17, z0 + 1.1), (0, 0.18, z0 + 0.7)], [.10, .15, .17, .10], 12, 'marmor', flat=0.45))
    for s in (-1, 1):  # Arme mit weiten Ärmeln, Hände auf der Reide
        L.append(tube([(s * .17, .03, z0 + 1.28), (s * .275, -.03, z0 + 1.06), (s * .255, -.13, z0 + .93), (s * .12, -.255, z0 + .93)], [.075, .082, .095, .088], 12, 'marmor'))
        L.append(tube([(s * .255, -.12, z0 + .92), (s * .19, -.19, z0 + .76), (s * .2, -.16, z0 + .62)], [.09, .06, .01], 8, 'marmor', flat=0.6)); L.append(tube([(s * .14, -.25, z0 + .94), (s * .02, -.31, z0 + .955), (-s * .03, -.32, z0 + .95)], [.045, .042, .02], 8, 'marmor'))
    sculpt(L, 2100, 0.018, 3)
    key(T(0, -0.325, z0 + .9, s=1.0), 'messing', 1.12)
    for s in (-1, 1):  # Schwingen: Knochenbogen, Deckfedern, Armschwingen, Handschwingen
        root = Vector((s * .07, .17, z0 + 1.18)); bone = [root, root + Vector((s * .17, .10, .26)), root + Vector((s * .36, .12, .40)), root + Vector((s * .50, .08, .30)), root + Vector((s * .56, .05, .10))]
        tube(bone, [.05, .062, .058, .045, .02], 6, 'marmor')
        def at(t): t *= len(bone) - 1; i = min(int(t), len(bone) - 2); return bone[i].lerp(bone[i + 1], t - i)
        for row, (cnt, l0, l1, w, back, t0, t1) in enumerate(((10, .62, 1.18, .072, .05, .12, 1.0), (9, .40, .62, .07, .02, .08, .95), (8, .22, .32, .062, -.012, .05, .9))):
            for i in range(cnt):
                u = i / (cnt - 1); p = at(t0 + (t1 - t0) * u) + Vector((0, back, 0)); l = l0 + (l1 - l0) * (u ** 0.8 if row == 0 else u); a = (0.12 + 0.1 * row) * (1 - u) * -s + s * 0.16 * u; d = Vector((sin(a) * 1.0, 0.03, -cos(a)))
                q = Vector((cos(a), 0, sin(a))); pts = [(0, .45), (.3, .95), (.72, 1.0), (.92, .62), (1, .08)]; rg = []
                for t, k in pts: c = p + d * l * t + Vector((0, 0.05 * t * t, 0)); rg.append([c - q * w * k, c + Vector((0, -.016 * k, 0)), c + q * w * k, c + Vector((0, .010, 0))])
                loft(rg, 'marmor' if (i + row) % 3 else 'marmor2')
    export('engel')

# ---------------------------------------------------------------- Steinerner Rabe
def rabe():
    clear(); L = []
    def ell(y, z, rx, rz, n=14): return [(cos(TAU * i / n) * rx, y, z + sin(TAU * i / n) * rz) for i in range(n)]
    L.append(loft([ell(.20, .20, .02, .02), ell(.14, .235, .07, .07), ell(.04, .28, .105, .11), ell(-.06, .33, .11, .12), ell(-.13, .39, .085, .095), ell(-.16, .45, .055, .06)], 'basalt', T(rx=0)))
    L.append(ball(.082, 'basalt', y=-.155, z=.49, s=(.88, 1.08, .92), sub=2)); L.append(tube([(0, -.21, .495), (0, -.28, .485), (0, -.345, .45)], [.042, .03, .006], 8, 'basalt'))
    for s in (-1, 1): L.append(tube([(s * .035, 0, .2), (s * .045, -.02, .09)], [.045, .02], 8, 'basalt'))
    sculpt(L, 420, .014, 2, 'basalt')
    for s in (-1, 1):
        for i in range(5): tube([(s * (.10 - i * .006), -.09 + i * .03, .37 - i * .012), (s * (.118 - i * .01), .06 + i * .03, .275 - i * .008), (s * (.07 - i * .012), .23 + i * .035, .19 - i * .012)], [.03, .042, .006], 4, 'basalt', flat=.4)
        tube([(s * .045, -.02, .12), (s * .045, -.02, .02)], .012, 5, 'basalt'); [tube([(s * .045, -.02, .02), (s * .045 + a, -.02 + b, .008)], [.012, .004], 4, 'basalt') for a, b in ((0, -.08), (.045, -.06), (-.045, -.06), (0, .05))]
        ball(.012, 'rune', x=s * .049, y=-.192, z=.505, sub=0)
    for i in range(5): tube([(0, .15, .21), ((i - 2) * .025, .30, .14), ((i - 2) * .042, .42, .085 + abs(i - 2) * .008)], [.02, .03, .008], 4, 'basalt', flat=.35)
    export('rabe')

# ---------------------------------------------------------------- Friedhofszaun, ein Feld 2,4 m mit Pfosten links
def zaun():
    clear(); I = 'iron'
    box(2.42, .3, .22, 'stone_dark', z=0, bev=.03); box(2.42, .2, .06, 'stone2', z=.22, bev=.015, top=(2.42, .14))
    box(.11, .11, 1.62, I, x=-1.2, z=.2, bev=.01); lathe([(.085, 1.8), (.095, 1.83), (.05, 1.87), (.085, 1.94), (.07, 2.02), (.005, 2.1)], 6, I, T(-1.2, 0, 0))
    for z in (.42, 1.42): box(2.4, .045, .04, I, z=z, bev=0)
    n = 11
    for i in range(1, n):
        x = -1.2 + 2.4 * i / n; tall = i % 2; top = 1.72 if tall else 1.52
        lathe([(.013, .28), (.013, top)], 4, I, T(x, 0, 0), cap=False); lathe([(.013, top), (.036, top + .05), (.001, top + .2)], 4, I, T(x, 0, 0), cap=False)
        if tall: lathe([(.012, .9), (.03, .93), (.012, .96)], 4, I, T(x, 0, 0), cap=False)
    for i in range(5):  # Zierschnecken zwischen den Riegeln
        cx = -1.2 + 2.4 * (2 * i + 1.0) / n
        for s in (-1, 1): tube([(cx + s * (.03 + r * cos(a)) , 0, 1.16 + r * sin(a) + .02 * k) for k, (a, r) in enumerate([(-pi / 2 + .62 * j, .155 - .0155 * j) for j in range(9)])], .009, 3, I, cap=False)
    export('zaun')

# ---------------------------------------------------------------- Keltenkreuz auf Stufensockel
def kreuz():
    clear(); box(.95, .62, .2, 'stone_dark', bev=.035); box(.72, .46, .2, 'stone2', z=.2, bev=.035); A = T(0, 0, .38, rx=-.045, ry=.05)
    def arm(a, b, c): return [(-a, 0), (a, 0), (b, c)]
    h = 1.22; o = [(-.17, 0), (.17, 0), (.115, h - .2), (.075, h - .1), (.13, h - .085), (.36, h - .13), (.36, h + .13), (.13, h + .085), (.085, h + .13), (.13, h + .38), (-.13, h + .38), (-.085, h + .13), (-.13, h + .085), (-.36, h + .13), (-.36, h - .13), (-.13, h - .085), (-.075, h - .1), (-.115, h - .2)]
    extr(o, .17, 'marmor2', A, .018); k = 28
    for i in range(k):
        a, b = TAU * i / k, TAU * (i + 1) / k
        if any(abs(((a + TAU / k / 2 - q + pi) % TAU) - pi) < .33 for q in (0, pi / 2, pi, 3 * pi / 2)): continue
        P = [(cos(w) * r, h + sin(w) * r) for w, r in ((a, .225), (a, .305), (b, .305), (b, .225))]; extr(P, .10, 'marmor2', A)
    for y in (-.1, .1): lathe([(.085, 0), (.075, .03), (.03, .045)], 10, 'marmor', A @ T(0, y, h, rx=pi / 2 if y < 0 else -pi / 2))
    for i in range(4):  # Flechtband auf dem Schaft
        z = .2 + i * .2; extr([(0, z - .075), (.07, z), (0, z + .075), (-.07, z)], .2, 'marmor', A, .008)
    for s in (-1, 1): extr([(s * .27 - .05, h), (s * .27, h - .05), (s * .27 + .05, h), (s * .27, h + .05)], .2, 'marmor', A, .008)
    for x, y, r in ((.5, .2, .11), (-.46, .28, .09), (.42, -.33, .07)): ball(r, 'stone_dark', x, y, .03, (1.2, 1, .7), 1)
    export('kreuz')

# ---------------------------------------------------------------- Trauerweide (Krone in y gestaucht: steht vor einer Mauer)
def weide():
    clear(); tr = [(0, 0, -.2), (.05, .02, .5), (-.05, .05, 1.3), (.12, .02, 2.1), (.05, 0, 2.7)]
    def wob(p, r, n, k): return p
    tube(tr, [.52, .36, .29, .27, .24], 9, 'rinde', tw=.18)
    for i in range(7): a = i / 7 * TAU + .3; tube([(cos(a) * .2, sin(a) * .2, .5), (cos(a) * .5, sin(a) * .5, .12), (cos(a + .2) * .95, sin(a + .2) * .95, -.12)], [.13, .12, .03], 5, 'rinde2')
    ball(.13, 'schwarz', y=-.27, z=1.25, x=-.05, s=(.75, .6, 1.25), sub=1)
    tips = []
    for i in range(9):
        a = i / 9 * TAU + .25 * rnd.random(); L = 1.35 + .5 * rnd.random(); h = 3.75 + .6 * rnd.random(); b = [Vector(tr[-1 if i % 2 else -2]), Vector((cos(a) * L * .35, sin(a) * L * .28, h - .55)), Vector((cos(a) * L * .75, sin(a) * L * .6, h)), Vector((cos(a) * L * 1.2, sin(a) * L * .92, h - .22))]
        tube(b, [.13, .085, .05, .02], 5, 'rinde'); tips += [(b[1].lerp(b[2], .6), .75, a), (b[2], 1, a), (b[2].lerp(b[3], .5), 1, a), (b[3], .95, a)]
    for c, k, a in tips:  # herabhängende Ruten
        for j in range(2):
            w = a + (rnd.random() - .5) * 2.3; r = .12 + .42 * rnd.random(); top = c + Vector((cos(w) * r, sin(w) * r * .8, .05 - .22 * r)); L = min(top.z - .55 - .9 * rnd.random(), 3.3) * k; n = 8; P, R = [c + Vector((0, 0, .04))], [.02]
            for i in range(n): t = i / (n - 1); P.append(top + Vector((cos(w) * .22 * t * (2 - t), sin(w) * .2 * t * (2 - t), -L * t)) + Vector((rnd.uniform(-.03, .03), rnd.uniform(-.03, .03), 0))); R.append((.058 if i % 2 else .026) * (1 - .45 * t) if i < n - 1 else .004)
            tube(P, R, 3, 'laub' if j % 3 else 'laub2', cap=False, flat=.55, tw=.5)
    for r, z, w, m in ((.0, 4.62, .78, 'laub2'), (.72, 4.3, .62, 'laub'), (1.32, 3.86, .5, 'laub')):  # gewölbte Krone aus Laubkissen, darüber fallende Ruten
        n = 1 if r == 0 else 5 if r < 1 else 8
        for i in range(n):
            a = i / n * TAU + z; c = Vector((cos(a) * r, sin(a) * r * .8, z)); b = ball(w, m, c.x, c.y, c.z, (1.0, .9, .62), 1)
            for v in b.data.vertices: v.co += Vector((noise.noise(v.co * 2.1), noise.noise(v.co * 2.3 + Vector((7, 0, 0))), noise.noise(v.co * 1.9 + Vector((0, 9, 0))) * .7)) * .22
    for i in range(34):
        a = i * 2.399; r = .35 + 1.15 * ((i % 13) / 12); z = 4.95 - .42 * r * r; n = 6; L = 1.1 + 1.0 * rnd.random(); P = [Vector((cos(a) * (r + .5 * t ** .6), sin(a) * (r + .5 * t ** .6) * .8, z - L * t ** 1.5)) for t in [k / (n - 1) for k in range(n)]]; tube(P, [.03, .07, .055, .07, .045, .004], 3, 'laub2' if i % 3 else 'laub', cap=False, flat=.5, tw=.4)
    export('weide')

# ---------------------------------------------------------------- Zeras Siegelpresse
def presse():
    clear(); W, D, G = 'wood_dark', 'wood2', 'gold'
    box(1.9, 1.05, .16, W, z=0, bev=.03); box(1.7, .9, .1, D, z=.16, bev=.02)
    for x in (-.62, .62):
        box(.34, .74, .5, D, x=x, z=.26, bev=.03, top=(.3, .66)); box(.36, .76, .05, G, x=x, z=.7, bev=.01)
    box(1.8, .92, .16, W, z=.76, bev=.03); box(1.84, .96, .035, G, z=.8, bev=.008)
    lathe([(.34, .92), (.36, .95), (.36, 1.0), (.3, 1.03)], 20, 'stone_dark'); lathe([(.25, 1.03), (.262, 1.045), (.25, 1.062), (.17, 1.07)], 18, 'violett'); extr([(-.4, -.24), (.4, -.27), (.42, .25), (-.38, .27)], .012, 'papier', T(0, -.03, 1.032, rx=-pi / 2))
    for x in (-.74, .74):  # gedrechselte Säulen
        lathe([(.13, .92), (.13, .99), (.09, 1.03), (.075, 1.1), (.1, 1.22), (.115, 1.4), (.1, 1.6), (.07, 1.76), (.09, 1.82), (.09, 1.86), (.12, 1.9), (.12, 1.96)], 10, D, T(x))
        for z in (1.045, 1.79): lathe([(.09, z - .02), (.115, z), (.09, z + .02)], 10, G, T(x), cap=False)
        lathe([(.1, 2.3), (.06, 2.35), (.1, 2.43), (.085, 2.52), (.0, 2.62)], 8, G, T(x))
    X = [(-.95, 1.96), (.95, 1.96), (.98, 2.1), (.86, 2.3), (.45, 2.28), (.25, 2.4), (-.25, 2.4), (-.45, 2.28), (-.86, 2.3), (-.98, 2.1)]; extr(X, .3, W, None, .03)
    for y in (-.165, .165):
        lathe([(.13, 0), (.13, .02), (.09, .035), (.02, .05)], 14, G, T(0, y, 2.18, rx=pi / 2 if y < 0 else -pi / 2)); [ball(.03, G, s * .7, y, 2.12, sub=1) for s in (-1, 1)]
    R = []  # Spindel mit Gewinde
    for i in range(75): t = i / 74; R.append((cos(t * TAU * 9) * .085, sin(t * TAU * 9) * .085, 1.42 + t * 1.42))
    tube(R, .022, 4, 'silber', cap=True); lathe([(.078, 1.36), (.078, 2.95)], 10, 'iron')
    lathe([(.2, 1.36), (.24, 1.4), (.24, 1.46), (.12, 1.52), (.1, 1.6)][::1], 14, G); lathe([(.15, 1.18), (.21, 1.2), (.21, 1.36)], 14, 'iron'); lathe([(.135, 1.165), (.15, 1.18)], 14, G)
    z = 2.86; ring = [(cos(TAU * i / 22) * .62, sin(TAU * i / 22) * .62, z) for i in range(23)]; tube(ring, .035, 6, W, cap=False)  # Schwungrad
    lathe([(.12, z - .07), (.15, z), (.12, z + .07), (.05, z + .13), (.075, z + .2), (.0, z + .27)], 10, G)
    for i in range(6): a = i / 6 * TAU; tube([(cos(a) * .1, sin(a) * .1, z), (cos(a) * .35, sin(a) * .35, z), (cos(a) * .6, sin(a) * .6, z)], [.03, .022, .03], 5, G); lathe([(.03, 0), (.045, .06), (.05, .14), (.02, .2)], 6, D, T(cos(a) * .64, sin(a) * .64, z, ry=pi / 2, rz=a))
    for i in range(5): lathe([(.045, 0), (.05, .012), (.042, .026)], 9, 'violett', T(-.55 + .11 * (i % 3), -.22 + .13 * (i // 3), .92)) # fertige Siegel
    lathe([(.03, 0), (.035, .02), (.018, .05), (.022, .12), (.035, .17), (.02, .2)], 8, G, T(.56, -.22, .92)); lathe([(.03, 0), (.035, .02), (.018, .05), (.022, .1), (.034, .14), (.02, .17)], 8, 'silber', T(.66, -.05, .92))
    export('presse')

# ---------------------------------------------------------------- Archivregal (2,1 × 2,5 m)
def regal():
    clear(); W, D = 'wood_dark', 'wood2'; H = 2.35
    for x in (-1.02, 0, 1.02): box(.07, .42, H, W, x=x, z=0, bev=.012)
    box(2.02, .03, H, D, y=.195, z=0, bev=0); box(2.2, .5, .12, W, z=0, bev=.02); extr([(-1.13, H), (1.13, H), (1.18, H + .07), (1.18, H + .11), (.5, H + .13), (.3, H + .25), (0, H + .3), (-.3, H + .25), (-.5, H + .13), (-1.18, H + .11), (-1.18, H + .07)], .48, W, None, .015); lathe([(.09, 0), (.09, .02), (.05, .035)], 12, 'gold', T(0, -.24, H + .14, rx=pi / 2))
    zs = [.12, .62, 1.08, 1.52, 1.95]
    for z in zs[1:]: box(2.02, .4, .04, W, y=0, z=z - .04, bev=.008)
    cols = ['violett', 'leder', 'leder2', 'violett2', 'papier2', 'blau2', 'rot']
    def books(x0, x1, z, hh):
        x = x0
        while x < x1 - .05:
            w = rnd.uniform(.045, .09); h = hh * rnd.uniform(.72, .97); lean = 0
            if x + w > x1: break
            c = rnd.choice(cols); y = -.02 + rnd.uniform(-.02, .02); v = [(x, y - .13), (x + w * .5, y - .148), (x + w, y - .13), (x + w, y + .13), (x, y + .13)]; loft([[(a, b, z) for a, b in v], [(a, b, z + h) for a, b in v]], c)
            if rnd.random() < .55: loft([[(a + (.002 if a > x + w * .6 else -.002 if a < x + w * .4 else 0), b - .004, z + h * .7 + q) for a, b in v[:3]] for q in (0, .022)], 'gold', cap=False, closed=False)
            x += w + .004
    def rolls(x0, x1, z, rows):
        r = .052; n = int((x1 - x0) / (2 * r))
        for k in range(rows):
            for i in range(n - k):
                if rnd.random() < .12: continue
                x = x0 + r + 2 * r * i + r * k; zz = z + r + k * r * 1.74; l = rnd.uniform(.28, .36); m = rnd.choice(('papier', 'papier', 'papier2')); lathe([(r * .94, 0), (r * .94, l)], 6, m, T(x, -.17 + rnd.uniform(-.03, .03), zz, rx=-pi / 2))
                if rnd.random() < .35: lathe([(.026, 0), (.02, .012)], 7, 'violett', T(x + .01, -.205, zz - .05, rx=pi / 2)); extr([(x, zz), (x + .02, zz), (x + .018, zz - .06), (x - .002, zz - .06)], .004, 'rot', T(0, -.2, 0))
    books(-.97, -.05, zs[0], .42); rolls(.06, .97, zs[0], 3); rolls(-.97, -.06, zs[1], 3); books(.05, .7, zs[1], .38); books(-.97, -.35, zs[2], .37); rolls(.06, .97, zs[2], 2); rolls(-.97, -.06, zs[3], 2); books(.05, .95, zs[3], .35); books(-.8, -.05, zs[4], .33)
    box(.26, .24, .2, 'wood', x=-.2, z=zs[2], bev=.02); lathe([(.05, 0), (.03, .1), (.06, .2), (.09, .26), (.07, .3)], 9, 'gold', T(.83, -.02, zs[1])); box(.5, .3, .22, 'leder', x=.5, z=zs[4], bev=.03); box(.52, .06, .23, 'gold', x=.5, y=-.13, z=zs[4], bev=0)
    export('regal')

# ---------------------------------------------------------------- Berts Schreibpult
def feder(mx, L=.42, mat='feder'):
    rg = []
    for t, w in ((0, .004), (.3, .006), (.36, .03), (.6, .045), (.82, .035), (1, .003)): c = Vector((.16 * t * t * L / .42, 0, t * L)); rg.append([c + Vector((-w * .6, -.0, -.02 * (w > .01))), c + Vector((0, -.006, 0)), c + Vector((w, 0, .02 * (w > .01))), c + Vector((0, .006, 0))])
    loft(rg, mat, mx)

def pult():
    clear(); W, D = 'wood2', 'wood_dark'
    for x in (-.78, .78):
        box(.4, .72, .7, W, x=x, z=.04, bev=.025); box(.44, .76, .06, D, x=x, z=0, bev=.012)
        for i in range(3): box(.32, .03, .185, 'wood', x=x, y=-.365, z=.1 + i * .21, bev=.012); lathe([(.012, 0), (.022, .02), (.016, .035)], 7, 'messing', T(x, -.38, .19 + i * .21, rx=pi / 2))
    box(2.1, .92, .07, D, z=.74, bev=.02); box(2.06, .88, .02, 'blau2', z=.80, bev=0)  # Schreibfläche mit Leder
    for i in range(6): x = -.95 + i * .38; box(.04, .28, .34, W, x=x, y=.3, z=.81, bev=.008)  # Aufsatz mit Fächern
    box(2.0, .32, .045, D, y=.3, z=1.14, bev=.012); box(2.0, .02, .34, D, y=.43, z=.81, bev=0); extr([(-1.0, 1.18), (1.0, 1.18), (.6, 1.24), (.25, 1.36), (0, 1.4), (-.25, 1.36), (-.6, 1.24)], .05, D, T(0, .42, 0), .012); lathe([(.07, 0), (.07, .015), (.04, .025)], 10, 'silber', T(0, .39, 1.27, rx=pi / 2))
    for i in range(5):
        x = -.76 + i * .38
        for k in range(rnd.randint(2, 5)): box(.27, .2, .012, rnd.choice(('papier', 'papier2')), x=x + rnd.uniform(-.02, .02), y=.26, z=.815 + k * .016 + (.12 if i % 2 else 0), rz=rnd.uniform(-.1, .1), bev=0)
        if i % 2: box(.34, .26, .012, W, x=x, y=.3, z=.925, bev=0)
    P = T(0, -.18, .825)  # angefangener Brief, Siegel, Tinte, Feder
    box(.46, .34, .006, 'papier', x=.02, y=-.2, z=.822, rz=.08, bev=0); [box(.32 - .09 * (i == 5), .008, .002, 'tinte', x=-.0 - .045 * (i == 5), y=-.09 - i * .038, z=.829, rz=.08, bev=0) for i in range(6)]; box(.3, .22, .006, 'papier2', x=-.5, y=-.16, z=.822, rz=-.3, bev=0); lathe([(.035, 0), (.03, .012)], 9, 'blau', T(-.5, -.16, .828))
    lathe([(.055, 0), (.06, .03), (.05, .07), (.028, .085), (.034, .1)], 9, 'blau', T(.42, -.1, .822)); lathe([(.026, .1), (.02, .101)], 7, 'tinte', T(.42, -.1, .822)); feder(T(.425, -.1, .86, ry=.35, rz=.5), .5)
    lathe([(.09, 0), (.095, .012), (.03, .03), (.025, .14), (.05, .16), (.05, .175)], 9, 'messing', T(.78, -.12, .822)); lathe([(.032, .17), (.034, .3), (.028, .36), (.02, .355)], 8, 'wax', T(.78, -.12, .822))
    K = T(-.78, .28, 1.185); n = 24; loft([[(cos(TAU * i / n) * r * .13, sin(TAU * i / n) * r * .12, z if not (z > .05 and i % 4) else (.055 if i % 4 != 2 else .045)) for i in range(n)] for r, z in ((1, 0), (1.03, .03), (1.12, .12), (1.06, .12), (.97, .03), (.94, 0))], 'gold', K, cap=False); [ball(.014, 'blau' if i % 2 else 'rot', cos(TAU * i / 6) * .136, sin(TAU * i / 6) * .126, .03, sub=1, mx=K) for i in range(6)]
    box(.3, .22, .06, 'blau', x=.3, y=.28, z=1.185, rz=.2, bev=.01); box(.26, .2, .05, 'leder', x=.32, y=.28, z=1.245, rz=-.1, bev=.01)
    for i in range(7): a = rnd.random() * TAU; r = 1.0 + .35 * rnd.random(); ball(.06 + .025 * rnd.random(), 'papier', .55 + .5 * cos(a), -.72 + .28 * sin(a), .045, (1, 1.15, .8), 1)  # zerknüllte Entwürfe
    export('pult')

# ---------------------------------------------------------------- Emils Werkbank: Brief über Dampf öffnen, Schlüssel in Wachs drücken, Siegel fälschen
def werkbank():
    clear(); W, D = 'wood', 'wood_dark'
    for i in range(4): box(2.3 + rnd.uniform(-.06, .06), .205, .07, W if i % 2 else 'wood2', y=-.31 + i * .208, z=.8, x=rnd.uniform(-.03, .03), bev=.012)
    for x in (-.85, .85):
        for s in (-1, 1): box(.09, .09, .84, D, x=x, y=s * .3, z=0, rx=s * .12, bev=.012)
        box(.08, .7, .09, D, x=x, z=.3, bev=.01); box(.1, .84, .08, D, x=x, z=.72, bev=.01)
    box(1.75, .09, .07, D, z=.31, bev=.01)
    for i, (x, y) in enumerate(((-.86, -.05), (-.56, -.16))):  # Wachsblöcke mit Schlüsselabdruck
        A = T(x, y, .87, rz=.15 - .4 * i); box(.24, .34, .075, 'wachs2', bev=.018, mx=A); key(A @ T(0, .06, .076, rx=pi / 2, s=(1, .28, 1)), 'leder2', .3, 5)
    key(T(-.3, -.22, .885, rx=pi / 2, rz=.9), 'silber', .34); key(T(-.82, .26, .885, rx=pi / 2, rz=1.9), 'messing', .3)
    for i in range(3):  # drei gefälschte Petschafte
        lathe([(.034, 0), (.04, .02), (.02, .045), (.02, .06)], 8, 'messing', T(-.25 + i * .12, .24, .87)); lathe([(.02, .06), (.032, .11), (.03, .16), (.012, .19)], 7, ('violett', 'blau', 'rot')[i], T(-.25 + i * .12, .24, .87))
        lathe([(.045, 0), (.05, .008), (.036, .014)], 9, ('violett', 'blau', 'rot')[i], T(-.24 + i * .115, .08, .87))
    lathe([(.075, 0), (.08, .02), (.06, .05), (.065, .06)], 9, 'iron', T(.42, .1, .87)); [tube([(.42 + cos(a) * .12, .1 + sin(a) * .12, .87), (.42 + cos(a) * .1, .1 + sin(a) * .1, 1.03)], .008, 4, 'iron') for a in (0, 2.1, 4.2)]  # Dreibein, Kessel
    lathe([(.09, 1.03), (.135, 1.07), (.15, 1.14), (.12, 1.21), (.06, 1.24), (.065, 1.25), (.02, 1.27), (.028, 1.29), (.01, 1.31)], 11, 'messing', T(.42, .1, 0)); tube([(.55, .1, 1.12), (.63, .1, 1.17), (.67, .1, 1.25)], [.03, .022, .016], 6, 'messing'); tube([(.42 + cos(a) * .13, .1, 1.18 + sin(a) * .17) for a in [i * pi / 6 for i in range(7)]], .009, 4, 'iron')
    for i in range(6): box(.24, .165, .007, 'papier' if i % 2 else 'papier2', x=.86 + rnd.uniform(-.03, .03), y=-.16 + rnd.uniform(-.03, .03), z=.872 + i * .008, rz=rnd.uniform(-.5, .5), bev=0)
    lathe([(.028, 0), (.024, .01)], 8, 'rot', T(.86, -.17, .922)); box(.2, .14, .007, 'papier', x=.74, y=.16, z=.95, ry=-.5, bev=0)
    lathe([(.035, 0), (.04, .05), (.03, .13), (.02, .125)], 7, 'wax', T(.12, .27, .87)); tube([(.1, -.27, .885), (.3, -.24, .885), (.34, -.235, .885)], [.012, .012, .004], 5, 'iron'); tube([(-.02, -.29, .885), (.1, -.27, .885)], .02, 6, 'wood2')
    A = T(.98, .2, .875, rx=pi / 2 - .25, rz=.3); tube([(cos(TAU * i / 12) * .075, 0, .075 + sin(TAU * i / 12) * .075) for i in range(13)], .009, 4, 'messing', A, cap=False); tube([(0, 0, 0), (0, 0, -.13)], .012, 5, D, A)
    for x, y, h in ((-.35, .02, .5), (.25, -.05, .42)): lathe([(.17, 0), (.24, .06), (.26, .2), (.2, .34), (.09, h - .06), (.11, h), (.05, h - .01)], 9, 'papier2', T(x, y, 0))  # Postsäcke darunter
    for i in range(5): box(.16, .012, .11, 'papier', x=-.35 + rnd.uniform(-.06, .06), y=.02 + rnd.uniform(-.05, .05), z=.44, rx=rnd.uniform(-.4, .4), ry=rnd.uniform(-.6, .6), rz=rnd.uniform(0, 3), bev=0)
    export('werkbank')

# ---------------------------------------------------------------- Kerzenmeer: 13 Kerzen in einer Wachslache (Radius 0,7)
def kerzen():
    clear(); pos = []; tries = 0
    while len(pos) < 13 and tries < 4000:
        tries += 1; a = rnd.random() * TAU; r = .56 * math.sqrt(rnd.random()); x, y = cos(a) * r, sin(a) * r * .85; q = rnd.uniform(.03, .055)
        if any(math.hypot(x - p[0], y - p[1]) < q + p[2] + .06 for p in pos): continue
        pos.append((x, y, q, .1 + (.5 * (1 - r / .6) + .16) * rnd.uniform(.45, 1.1)))
    n = 18; loft([[(cos(TAU * i / n) * (R + .07 * sin(3 * TAU * i / n + 1) + .05 * sin(7 * TAU * i / n)) , sin(TAU * i / n) * (R + .07 * sin(3 * TAU * i / n + 1) + .05 * sin(7 * TAU * i / n)) * .86, z) for i in range(n)] for R, z in ((.60, 0), (.575, .014), (.48, .026), (.2, .034))], 'wachs2')
    out = []
    for i, (x, y, q, h) in enumerate(pos):
        w = 6; s = [rnd.uniform(.9, 1.12) for _ in range(w)]; dr = [max(0, sin(k * 2.4 + i)) * .3 for k in range(w)]; m = 'wax' if i % 4 else 'wachs2'
        loft([[(x + cos(TAU * k / w) * q * f * s[k] * (1 + dr[k] * g), y + sin(TAU * k / w) * q * f * s[k] * (1 + dr[k] * g), .02 + z * h - (dr[k] * .03 if z == 1 and f > .9 else 0)) for k in range(w)] for z, f, g in ((0, 1.35, 1), (.12, 1.08, 1), (.78, 1.0, .9), (1, .97, .5), (.985, .74, 0))], m)
        tube([(x, y, .015 + h * .97), (x + .004, y, .03 + h)], .005, 3, 'schwarz'); out.append((round(x, 3), round(.03 + h, 3), round(-y, 3)))
    print('KERZEN', out); export('kerzen')

# ---------------------------------------------------------------- Seelenkristalle
def kristall():
    clear(); 
    for i, (x, y, h, r, ax, ay) in enumerate(((0, 0, 1.0, .13, .05, -.06), (.17, .05, .66, .1, .34, .1), (-.17, .02, .74, .1, -.3, .08), (.03, -.17, .5, .085, .03, -.42), (-.09, .16, .56, .085, -.12, .4), (.27, -.11, .34, .07, .65, -.35), (-.27, -.12, .38, .07, -.6, -.32))):
        lathe([(r * .72, 0), (r, h * .3), (r * .92, h * .74), (r * .06, h)], 6, 'rune' if i in (0, 4, 5) else 'seele', T(x, y, .02, rx=-ay, ry=ax, rz=i), off=.3 * i)
    for i in range(9): a = i / 9 * TAU; ball(.12 + .05 * rnd.random(), 'basalt', cos(a) * .33, sin(a) * .31, .02, (1.2, 1, .75), 1)
    ball(.3, 'basalt', 0, 0, 0, (1.1, 1.05, .35), 1); export('kristall')

# ---------------------------------------------------------------- Sarkophag mit liegender Figur, die ihren Schlüssel behält (Länge entlang X, Kopf bei -x)
def ritter():
    clear(); box(2.4, 1.16, .16, 'stone_dark', bev=.03); box(2.16, .94, .5, 'stone2', z=.16, bev=.02); box(2.4, 1.16, .07, 'stone', z=.66, bev=.02); box(2.3, 1.06, .07, 'stone2', z=.73, bev=.025)
    for s in (-1, 1):
        for i in range(5):
            x = -.86 + i * .43; w = .15; a = [(x - w, .2), (x + w, .2), (x + w, .43)] + [(x + cos(q) * w, .43 + sin(q) * w) for q in (pi / 4, pi / 2, 3 * pi / 4)] + [(x - w, .43)]
            extr(a, .035, 'stone_dark', T(0, s * .475, 0), .008); lathe([(.05, 0), (.04, .02)], 8, 'marmor2', T(x, s * .492, .38, rx=pi / 2 * s))
    z = .8; L = []
    B = [(-.42, .13, .09), (-.33, .23, .11), (-.12, .23, .13), (.15, .19, .11), (.4, .2, .115), (.7, .19, .12), (.92, .17, .13), (1.0, .1, .1)]; n = 26
    L.append(loft([[(x, cos(TAU * i / n) * a * (1 + (.09 * sin(8 * TAU * i / n) if x > .05 else 0)), z + b * .72 + sin(TAU * i / n) * b * (1 + (.12 * sin(8 * TAU * i / n) if x > .05 else 0))) for i in range(n)] for x, a, b in B], 'marmor'))
    L.append(ball(.125, 'marmor', -.6, 0, z + .15, (1.15, .88, .95), 3)); L.append(ball(.02, 'marmor', -.6, 0, z + .275, (1.6, .8, 1.2), 1)); L.append(loft([[(-.86 + a, cos(TAU * i / 12) * .27, z + .03 + sin(TAU * i / 12) * .055) for i in range(12)] for a in (0, .06, .3, .36)], 'marmor'))
    for s in (-1, 1): L.append(tube([(-.32, s * .2, z + .13), (-.08, s * .27, z + .12), (.02, s * .17, z + .22), (-.06, s * .03, z + .27)], [.07, .068, .06, .05], 10, 'marmor')); L.append(ball(.09, 'marmor', 1.02, s * .075, z + .1, (.7, .75, 1.35), 2))
    sculpt(L, 1250, .018, 2)
    n = 20; loft([[(-.70 + sx, cos(TAU * i / n) * r, z + .15 + sin(TAU * i / n) * r * 1.05) for i in range(n)] for sx, r in ((0, .118), (-.02, .13), (-.1 , .145), (-.09, .125), (.0, .112))], 'messing', cap=False); [ball(.022, 'messing', -.81, cos(TAU * i / 7) * .137, z + .15 + sin(TAU * i / 7) * .145, sub=0) for i in range(7)]
    key(Matrix(((0, 0, -1, -.1), (1, 0, 0, 0), (-.0, -1, 0, z + .3), (0, 0, 0, 1))), 'messing', .86)
    export('ritter')

ALLE = dict(engel=engel, rabe=rabe, zaun=zaun, kreuz=kreuz, weide=weide, presse=presse, regal=regal, pult=pult, werkbank=werkbank, kerzen=kerzen, kristall=kristall, ritter=ritter)
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else list(ALLE)
for a in args: ALLE[a]()
