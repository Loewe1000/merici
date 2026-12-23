"""Modelle für Höhle und Strand: Wrack, Ruderboot, Portalring, Hort, Anker, Leuchtfeuer, Treibholz, Strandgut, Posttasche.

Aufruf (im Ordner crypto-castle):
  /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python blender/hoehle.py [-- name …]

Erzeugt assets/blender/hoehle_*.glb. Blender (x, y, z) -> three.js (x, z, -y).
Materialnamen wood, wood2, wood_dark, iron, stone, stone2, stone_dark, gold, coal, flame, rune ordnet src/engine.js den Oberflächen der Burg zu,
alle anderen Namen werden zu Stoff in der angegebenen Farbe.
"""
import bpy, bmesh, math, os, random, sys
from mathutils import Vector, Matrix, Quaternion

OUT = os.environ.get('HOEHLE_OUT') or os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'blender')
ONLY = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
TAU = math.tau; V = Vector

def lin(h):
    c = [(h >> 16) & 255, (h >> 8) & 255, h & 255]
    return [((v / 255) / 12.92) if v / 255 <= 0.04045 else (((v / 255 + 0.055) / 1.055) ** 2.4) for v in c]

COL = dict(wood=0xb8683a, wood2=0xa45a31, wood_dark=0x7a4426, iron=0x4a4d55, gold=0xe0a93a, stone=0x9a9da3, stone2=0x84878e, stone_dark=0x5d6066, coal=0x1c1512, flame=0xffb347, rune=0x7fe3ff,
           segel=0xb8ab8c, segelrot=0x7c2f28, tau=0x8f7a52, leder=0x6b4022, papier=0xe2d3a8, siegel=0x9c1f1a, muschel=0xd9c3a6, muschel2=0xc98f78, stern=0xb5532f, rubin=0xb01b2c, smaragd=0x1f9a62, saphir=0x2a5bc4, stroh=0xa88f4e)
_m = {}
def mat(n):
    if n not in _m:
        m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes.get('Principled BSDF'); b.inputs['Base Color'].default_value = (*lin(COL[n]), 1); b.inputs['Metallic'].default_value = 0; _m[n] = m
    return _m[n]

# ---- Netzsammler: alles landet in einem Objekt je Modell
class Bau:
    def __init__(s, seed=1): s.v, s.f, s.m, s.names, s.r, s.M = [], [], [], [], random.Random(seed), Matrix()
    def mi(s, n):
        if n not in s.names: s.names.append(n)
        return s.names.index(n)
    def add(s, vs, fs, m):
        b = len(s.v); s.v += [tuple(s.M @ V(p)) for p in vs]; k = s.mi(m); s.f += [tuple(b + i for i in f) for f in fs]; s.m += [k] * len(fs); return s
    # Kasten mit gefasten Längskanten entlang eines Weges: pts = Mittelpunkte, up/side je Punkt, w = Breite (side), t = Dicke (up)
    def sweep(s, pts, ups, w, t, m, fase=0.18, cap=True):
        n, vs, fs = len(pts), [], []; W = w if isinstance(w, (list, tuple)) else [w] * n; T = t if isinstance(t, (list, tuple)) else [t] * n
        for i, p in enumerate(pts):
            p = V(p); d = (V(pts[min(n - 1, i + 1)]) - V(pts[max(0, i - 1)])).normalized(); u = V(ups[i] if isinstance(ups, list) else ups); sd = d.cross(u).normalized(); u = sd.cross(d).normalized(); a, b, f = W[i] / 2, T[i] / 2, fase * min(W[i], T[i])
            q = [(a, -b + f), (a, b - f), (a - f, b), (-a + f, b), (-a, b - f), (-a, -b + f), (-a + f, -b), (a - f, -b)] if fase else [(a, -b), (a, b), (-a, b), (-a, -b)]
            vs += [p + sd * x + u * y for x, y in q]
        k = 8 if fase else 4
        for i in range(n - 1):
            for j in range(k): a, b = i * k + j, i * k + (j + 1) % k; fs.append((a, b, b + k, a + k))
        if cap: fs.append(tuple(range(k - 1, -1, -1))); fs.append(tuple((n - 1) * k + j for j in range(k)))
        return s.add(vs, fs, m)
    def stab(s, a, b, r0, r1, m, sides=6, cap=True):
        a, b = V(a), V(b); return s.rohr([a, b], [r0, r1], m, sides, cap)
    def rohr(s, pts, rs, m, sides=6, cap=True):
        n, vs, fs = len(pts), [], []; pts = [V(p) for p in pts]; rs = rs if isinstance(rs, (list, tuple)) else [rs] * n; d0 = (pts[1] - pts[0]).normalized(); u = d0.cross(V((0, 0, 1)) if abs(d0.z) < 0.9 else V((1, 0, 0))).normalized()
        for i, p in enumerate(pts):
            d = (pts[min(n - 1, i + 1)] - pts[max(0, i - 1)]).normalized(); u = (u - d * u.dot(d)).normalized(); w = d.cross(u)
            vs += [p + (u * math.cos(k / sides * TAU) + w * math.sin(k / sides * TAU)) * rs[i] for k in range(sides)]
        for i in range(n - 1):
            for j in range(sides): a, b = i * sides + j, i * sides + (j + 1) % sides; fs.append((a, b, b + sides, a + sides))
        if cap: fs.append(tuple(range(sides - 1, -1, -1))); fs.append(tuple((n - 1) * sides + j for j in range(sides)))
        return s.add(vs, fs, m)
    def dreh(s, prof, n, m, at=(0, 0, 0), rot=None, a0=0.0, sweep=TAU): # Rotationskörper um z, Profil von unten nach oben
        vs, fs, R = [], [], rot or Matrix(); zu = sweep > TAU - 1e-3; k = n if zu else n + 1
        for r, z in prof: vs += [V(at) + (R @ V((math.cos(a0 + i / n * sweep) * r, math.sin(a0 + i / n * sweep) * r, z))) for i in range(k)]
        for j in range(len(prof) - 1):
            for i in range(n):
                a, b = j * k + i, j * k + (i + 1) % k; f = (a, b, b + k, a + k)
                if prof[j][0] < 1e-4: f = (a, b + k, a + k)
                elif prof[j + 1][0] < 1e-4: f = (a, b, a + k)
                fs.append(f)
        return s.add(vs, fs, m)
    def ring(s, R, r, m, at=(0, 0, 0), rot=None, n=12, k=5, sweep=TAU):
        Q = rot or Matrix(); pts = [V(at) + Q @ V((math.cos(i / n * sweep) * R, math.sin(i / n * sweep) * R, 0)) for i in range(n + 1)]
        vs, fs = [], []; ax = Q @ V((0, 0, 1))
        for i in range(n + (0 if sweep > 6.28 else 1)): c = pts[i]; o = (c - V(at)).normalized(); vs += [c + (o * math.cos(j / k * TAU) + ax * math.sin(j / k * TAU)) * r for j in range(k)]
        L = len(vs) // k
        for i in range(n):
            for j in range(k): a, b = (i % L) * k + j, (i % L) * k + (j + 1) % k; c, d = ((i + 1) % L) * k + j, ((i + 1) % L) * k + (j + 1) % k; fs.append((a, c, d, b))
        return s.add(vs, fs, m)
    # Stein: Quader, leicht verzogen, mit breiter Fase
    def stein(s, size, at, rot, m, bev=0.05, jit=0.03):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts: v.co = V((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2])) + V([s.r.uniform(-jit, jit) for _ in range(3)])
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bev, segments=1, affect='EDGES', profile=0.5); return s.bm(bm, at, rot, m)
    def bm(s, bm, at, rot, m):
        M = Matrix.Translation(V(at)) @ (rot.to_4x4() if rot else Matrix()); bm.verts.index_update(); s.add([M @ v.co for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], m); bm.free(); return s
    def export(s, name):
        bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
        me = bpy.data.meshes.new(name); me.from_pydata(s.v, [], s.f); [me.materials.append(mat(n)) for n in s.names]; me.polygons.foreach_set('material_index', s.m); me.validate(); me.update()
        o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, f'hoehle_{name}.glb'), export_format='GLB', use_selection=True, export_apply=True, export_yup=True)
        me.calc_loop_triangles(); print('exportiert:', name, len(me.loop_triangles), 'Dreiecke')

def E3(x=0, y=0, z=0): return Matrix.Rotation(z, 4, 'Z') @ Matrix.Rotation(y, 4, 'Y') @ Matrix.Rotation(x, 4, 'X')

# ---------------------------------------------------------------- Bootsrumpf: Bug bei +x. Klinkerplanken, Spanten, Kiel, Steven
class Rumpf:
    def __init__(s, L, B, H, heck=0.62, sprung=0.9, voll=2.4): s.L, s.B, s.H, s.heck, s.sprung, s.voll = L, B, H, heck, sprung, voll
    def b(s, t): q = 2 * t - 1; k = max(0.0, 1 - abs(q) ** s.voll) ** 0.75; return s.B * (max(k, s.heck * (1 - 0.25 * (t / 0.3))) if t < 0.3 else k)
    def k(s, t): return s.H * (0.42 * max(0, (t - 0.72) / 0.28) ** 2.2 + 0.16 * max(0, (0.18 - t) / 0.18) ** 2)
    def h(s, t): return s.H + s.sprung * (2 * t - 0.9) ** 2
    def p(s, t, u, out=0.0): # t = Länge, u = 0 Kiel … 1 Bordkante
        a = u * math.pi / 2; y = s.b(t) * math.sin(a) ** 0.72 + out * math.sin(a) ** 0.5; z = s.k(t) + (s.h(t) - s.k(t)) * (0.12 * u + 0.88 * (1 - math.cos(a)) ** 0.95) - out * 0.6 * math.cos(a); return V(((t - 0.5) * s.L, y, z))
    def normal(s, t, u): e = 0.01; a = s.p(min(1, t + e), u) - s.p(max(0, t - e), u); b = s.p(t, min(1, u + e)) - s.p(t, max(0, u - e)); n = a.cross(b); return (-n).normalized() if n.y < 0 else n.normalized()

def rumpf(B, R, strakes, dicke, bruch, seg=3, stuecke=3, ms=('wood', 'wood2', 'wood_dark')):
    r = B.r
    for sd in (1, -1):
        for j in range(strakes):
            u = (j + 0.5) / strakes; cuts = [0.0] + sorted(((i + r.uniform(-0.18, 0.18)) / stuecke) for i in range(1, stuecke)) + [1.0]
            for i in range(stuecke):
                t0, t1 = cuts[i] + 0.0015, cuts[i + 1] - 0.0015; q = bruch(sd, u, t0, t1)
                for a, b in (q if q is not None else [(t0, t1)]):
                    if b - a < 0.02: continue
                    ts = [a + (b - a) * k / seg for k in range(seg + 1)]; pts, ups, ws = [], [], []
                    for t in ts:
                        c = R.p(t, u, 0.012 + 0.010 * (j % 2)); n = R.normal(t, u); lo, hi = R.p(t, max(0.0, u - 0.5 / strakes)), R.p(t, min(1, u + 0.5 / strakes)); pts.append((c.x, c.y * sd, c.z)); ups.append((n.x, n.y * sd, n.z)); ws.append((hi - lo).length * 1.12)
                    B.sweep(pts, ups, ws, dicke, ms[(j * 2 + i + (sd > 0)) % 3] if r.random() < 0.75 else ms[2], fase=0.2)

def spanten(B, R, n, w, t, enden, m='wood_dark', innen=0.09):
    for i in range(n):
        tt = 0.08 + 0.82 * i / (n - 1)
        for sd in (1, -1):
            top = enden(sd, tt, i); us = [0.02 + (top - 0.02) * k / 5 for k in range(6)]; pts, ups = [], []
            for u in us: c = R.p(tt, min(1, u), -innen); n_ = R.normal(tt, min(1, u)); ov = max(0, u - 1) * R.H; pts.append((c.x, c.y * sd, c.z + ov)); ups.append((0, n_.y * sd, n_.z))
            B.sweep(pts, ups, w, t, m, fase=0.15)

# ---------------------------------------------------------------- Wrack der „Anna“: 13 m, geborstene Seite bei -y (three.js +z), gebrochener Mast
def wrack():
    B = Bau(5); R = Rumpf(12.6, 2.05, 2.5, heck=0.66, sprung=1.0); r = B.r
    def bruch(sd, u, t0, t1):
        if sd < 0: # große Bresche mittschiffs, ausgefranst
            lo, hi = 0.40 + 0.09 * math.sin(u * 17), 0.70 + 0.07 * math.sin(u * 11 + 2)
            if u > 0.24: return [(t0, min(t1, lo)), (max(t0, hi), t1)]
        if u > 0.80 and t0 < 0.36 and t1 > 0.2 and sd > 0: return [(t0, 0.22 + 0.05 * math.sin(u * 40)), (0.42 + 0.03 * math.sin(u * 60), t1)]
        if u > 0.9 and t1 > 0.93: return [(t0, 0.90)]
        return None
    rumpf(B, R, 10, 0.07, bruch)
    spanten(B, R, 13, 0.13, 0.12, lambda sd, t, i: (0.62 + 0.3 * r.random() if sd < 0 and 0.4 < t < 0.7 else 1.0 + 0.16 * r.random()))
    # Kiel, Steven mit Rabenkopf, Heckspiegel, Ruder
    B.sweep([((t - 0.5) * R.L, 0, R.k(t) - 0.08) for t in [i / 12 for i in range(13)]], (0, 0, 1), 0.2, 0.26, 'wood_dark')
    x1 = R.L / 2; st = [(x1 - 0.1, 0, R.k(1) - 0.1), (x1 + 0.12, 0, 1.7), (x1 + 0.3, 0, 2.6), (x1 + 0.62, 0, 3.5), (x1 + 1.0, 0, 4.0)]; B.sweep(st, [(1, 0, 0.1)] * 5, [0.24, 0.24, 0.24, 0.26, 0.3], [0.4, 0.42, 0.42, 0.4, 0.36], 'wood_dark')
    B.M = Matrix.Translation((x1 + 1.12, 0, 4.12)) @ E3(0, 0.25, 0); B.dreh([(0, -0.3), (0.2, -0.24), (0.27, -0.05), (0.25, 0.12), (0.15, 0.25), (0, 0.3)], 9, 'wood_dark'); B.dreh([(0.11, 0), (0.10, 0.2), (0.05, 0.42), (0, 0.56)], 6, 'gold', at=(0.12, 0, 0.02), rot=E3(0, 1.75, 0))
    for s in (1, -1): B.dreh([(0, -0.02), (0.055, 0), (0, 0.045)], 7, 'gold', at=(0.12, s * 0.225, 0.09), rot=E3(-s * 1.4, 0, 0)); 
    for k in range(4): B.sweep([(-0.05 - 0.05 * k, 0, 0.2 - 0.12 * k), (-0.32 - 0.05 * k, 0, 0.3 - 0.16 * k)], (0, 1, 0), 0.1, 0.08, 'wood_dark')
    B.M = Matrix()
    y0, z0, z1 = R.b(0), R.k(0), R.h(0) # Spiegel: Bretter mit zwei Fenstern
    for i in range(7):
        a, b = z0 + (z1 - z0 + 0.35) * i / 7, z0 + (z1 - z0 + 0.35) * (i + 1) / 7; c = (a + b) / 2; hw = y0 * min(1.0, 0.45 + 0.62 * math.sqrt(max(0, (c - z0) / (z1 - z0)))) ; x = -R.L / 2 - 0.05 - 0.1 * i / 7
        for lo, hi in ([(-hw, -0.82), (-0.34, 0.34), (0.82, hw)] if i in (4, 5) else [(-hw, hw)]):
            if hi - lo > 0.1: B.sweep([(x, lo, c), (x, (lo + hi) / 2, c), (x, hi, c)], (1, 0, 0), (b - a) * 0.97, 0.08, ['wood', 'wood2'][i % 2])
    for s in (-1, 1):
        for q in ((-0.26, 0), (0.26, 0)): B.sweep([(-R.L / 2 - 0.16, s * 0.58 + q[0], z0 + (z1 - z0 + 0.35) * 0.56), (-R.L / 2 - 0.17, s * 0.58 + q[0], z0 + (z1 - z0 + 0.35) * 0.87)], (1, 0, 0), 0.07, 0.07, 'wood_dark')
        B.sweep([(-R.L / 2 - 0.17, s * 0.58, z0 + 1.7), (-R.L / 2 - 0.18, s * 0.58, z0 + 2.45)], (1, 0, 0), 0.04, 0.04, 'wood_dark', fase=0); B.sweep([(-R.L / 2 - 0.175, s * 0.58 - 0.26, z0 + 2.1), (-R.L / 2 - 0.175, s * 0.58 + 0.26, z0 + 2.1)], (1, 0, 0), 0.04, 0.04, 'wood_dark', fase=0)
    B.M = Matrix.Translation((-R.L / 2 - 0.3, 0.1, 0.2)) @ E3(0.12, 0, 0.35); B.sweep([(-0.3, 0, -0.1), (-0.28, 0, 0.9), (-0.1, 0, 1.9), (-0.02, 0, 2.7)], (1, 0, 0), 0.1, [0.85, 0.7, 0.4, 0.22], 'wood2'); B.M = Matrix()
    # Reling, Decksbalken, Deckreste vorn und achtern
    for sd in (1, -1):
        for a, b in ([(0.02, 0.2), (0.43, 0.92)] if sd > 0 else [(0.02, 0.36), (0.74, 0.93)]): B.sweep([V((R.p(t, 1).x, (R.p(t, 1).y + 0.02) * sd, R.p(t, 1).z + 0.08)) for t in [a + (b - a) * k / 6 for k in range(7)]], (0, 0, 1), 0.22, 0.1, 'wood_dark')
    for i, t in enumerate([0.1, 0.2, 0.3, 0.42, 0.56, 0.72, 0.82]):
        y = R.b(t) - 0.12; z = R.h(t) - 0.75; B.sweep([(R.p(t, 0).x, -y if i != 4 else 0.3, z), (R.p(t, 0).x, 0, z + 0.05), (R.p(t, 0).x, y, z)], (0, 0, 1), 0.15, 0.15, 'wood_dark')
    for t0, t1, n in ((0.03, 0.36, 11), (0.70, 0.9, 9)):
        for j in range(n):
            y = -1.62 + 3.24 * (j + 0.5) / n; a, b = t0, t1 - (0.10 * r.random() if t0 < 0.5 else 0); b = min(b, 0.9); a += 0 if t0 < 0.5 else 0.08 * r.random()
            ts = [t for t in [a + (b - a) * k / 8 for k in range(9)] if R.b(t) - 0.14 > abs(y) + 0.1]
            if len(ts) > 2 and r.random() > 0.08: B.sweep([(R.p(t, 0).x, y, R.h(t) - 0.62 + 0.004 * (j % 2)) for t in (ts[0], ts[len(ts) // 2], ts[-1])], (0, 0, 1), 3.24 / n - 0.02, 0.055, ['wood', 'wood2'][j % 2], fase=0.1)
    # Mast: unterer Teil steht, obere Hälfte geknickt; Rah mit zerfetztem Segel, Ausguck
    mx = 0.4; B.rohr([(mx, 0, 0.1), (mx, 0, 2.5), (mx + 0.05, 0, 5.2), (mx + 0.1, 0, 6.6)], [0.21, 0.2, 0.175, 0.16], 'wood', 10)
    for z in (1.7, 3.9, 5.6): B.dreh([(0.20, -0.07), (0.215, -0.06), (0.215, 0.06), (0.20, 0.07)], 10, 'iron', at=(mx + 0.03, 0, z))
    for k in range(7): a = k / 7 * TAU; h = 0.25 + 0.4 * r.random(); B.dreh([(0.055, 0), (0.03, h * 0.6), (0, h)], 4, 'wood2', at=(mx + 0.1 + math.cos(a) * 0.1, math.sin(a) * 0.1, 6.5), rot=E3(-math.sin(a) * 0.15, math.cos(a) * 0.15, 0))
    B.dreh([(0.24, 5.0), (0.62, 5.1), (0.66, 5.18), (0.24, 5.2)], 10, 'wood_dark', at=(mx + 0.05, 0, 0))
    for k in range(10):
        if k not in (3, 4): a = (k + 0.5) / 10 * TAU; B.stab((mx + 0.05 + math.cos(a) * 0.6, math.sin(a) * 0.6, 5.15), (mx + 0.05 + math.cos(a) * 0.68, math.sin(a) * 0.68, 5.85), 0.035, 0.035, 'wood', 4)
    B.ring(0.68, 0.04, 'wood_dark', at=(mx + 0.05, 0, 5.85), n=14, k=4, sweep=TAU * 0.8)
    ym = Matrix.Translation((mx + 0.28, 0, 4.55)) @ E3(0.30, 0, 0.18); B.M = ym; B.rohr([(0, -2.9, 0), (0, -1, 0.03), (0, 1.2, 0.03), (0, 2.6, 0)], [0.07, 0.115, 0.115, 0.075], 'wood', 8)
    # Segel: Bahnen creme und rot, unten in Fetzen
    n, h0 = 9, 2.9; cols = [-2.55 + 5.0 * i / n for i in range(n + 1)]
    for i in range(n):
        L = (h0 * (0.62 + 0.38 * math.sin(i * 2.4 + 0.6) ** 2)) if i not in (4,) else 1.0; k = 6; vs, fs = [], []
        for q in range(k + 1):
            f = q / k; z = -0.1 - L * f; bau = lambda y: 0.42 * math.sin(min(1, -z / h0) * 2.4) * math.cos(y / 2.6 * 1.2) + 0.06 * math.sin(y * 5 + z * 3)
            a, b = cols[i] + 0.01, cols[i + 1] - 0.01; 
            if q == k: a, b = a + 0.12 * r.random(), b - 0.2 * r.random()
            vs += [(bau(a) + 0.12, a, z + (0.25 * r.random() if q == k else 0)), (bau(b) + 0.12, b, z + (0.25 * r.random() if q == k else 0))]
        for q in range(k): a = q * 2; fs.append((a, a + 1, a + 3, a + 2))
        m = 'segelrot' if i % 3 == 1 else 'segel'; B.add(vs, fs, m); B.add([(x - 0.012, y, z) for x, y, z in vs], [tuple(reversed(f)) for f in fs], m)
    for i in range(6): B.ring(0.125, 0.018, 'tau', at=(0, -2.3 + i * 0.92, 0.01), rot=E3(math.pi / 2, 0, 0), n=8, k=4)
    B.M = Matrix()
    seil = lambda a, b, hang, r_=0.022: B.rohr([V(a).lerp(V(b), k / 7) - V((0, 0, hang * 4 * (k / 7) * (1 - k / 7))) for k in range(8)], r_, 'tau', 4, cap=False)
    seil((mx + 0.1, 0, 6.3), (x1 + 0.5, 0, 3.4), 0.5); seil((mx, 0, 6.2), (-5.6, 1.1, R.h(0.05)), 0.35); seil((mx, 0.1, 5.1), (0.0, R.b(0.5) * 0.98, 2.5), 0.06); seil((mx, 0.1, 5.1), (-1.0, R.b(0.42) * 0.98, 2.5), 0.06)
    for z in (3.1, 3.6, 4.1, 4.6): f = (z - 2.5) / 2.6; ya = 0.1 + (R.b(0.5) * 0.98 - 0.1) * (1 - f); B.stab((0.0 + 0.4 * f, ya, z), (-1.0 + 1.4 * f, ya, z), 0.016, 0.016, 'tau', 4, cap=False)
    seil((mx + 0.28, -2.6, 3.75), (1.4, -1.9, 0.6), 0.1)
    # lose Planken und eine Kiste im Bauch
    for i in range(7): x, y = r.uniform(-1.6, 3.2), -2.1 - 1.5 * r.random(); B.M = Matrix.Translation((x, y, 0.08 + 0.03 * i % 0.1)) @ E3(r.uniform(-0.05, 0.05), r.uniform(-0.05, 0.05), r.uniform(0, 3)); B.sweep([(-0.9, 0, 0), (0, 0, 0.03), (0.8, 0, 0)], (0, 0, 1), 0.26, 0.06, ['wood', 'wood2'][i % 2]); 
    B.M = Matrix(); B.export('wrack')

# ---------------------------------------------------------------- Ruderboot „Bert“: 3,6 m
def ruderboot():
    B = Bau(8); R = Rumpf(3.6, 0.74, 0.62, heck=0.6, sprung=0.22, voll=2.6); rumpf(B, R, 5, 0.035, lambda *a: None, seg=6, stuecke=1); spanten(B, R, 6, 0.05, 0.05, lambda sd, t, i: 0.97, innen=0.035)
    B.sweep([((t - 0.5) * R.L, 0, R.k(t) - 0.03) for t in [i / 8 for i in range(9)]], (0, 0, 1), 0.07, 0.1, 'wood_dark'); x1 = R.L / 2; B.sweep([(x1 - 0.03, 0, R.k(1) - 0.05), (x1 + 0.06, 0, 0.55), (x1 + 0.15, 0, 1.02)], (1, 0, 0.2), 0.08, 0.13, 'wood_dark')
    for i in range(3): a = R.k(0) + 0.24 * i; hw = R.b(0) * (0.62 + 0.18 * i); B.sweep([(-R.L / 2 - 0.02, -hw, a + 0.12), (-R.L / 2 - 0.02, hw, a + 0.12)], (1, 0, 0), 0.23, 0.04, ['wood', 'wood2'][i % 2])
    for t in (0.26, 0.5, 0.74): y = R.b(t) - 0.03; B.sweep([(R.p(t, 0).x, -y, 0.42), (R.p(t, 0).x, y, 0.42)], (0, 0, 1), 0.24, 0.04, 'wood2')
    for sd in (1, -1): B.sweep([V((R.p(t, 1).x, (R.p(t, 1).y + 0.01) * sd, R.p(t, 1).z + 0.02)) for t in [k / 8 for k in range(9)]], (0, 0, 1), 0.075, 0.045, 'wood_dark')
    for a, b in (((-1.3, 0.25, 0.47), (1.25, 0.08, 0.6)), ((-1.2, -0.12, 0.47), (1.3, -0.22, 0.58))): a, b = V(a), V(b); d = (a - b).normalized(); B.stab(b, a, 0.022, 0.024, 'wood', 6); B.sweep([a, a + d * 0.15, a + d * 0.5, a + d * 0.6], (0, 0, 1), [0.05, 0.13, 0.15, 0.1], 0.025, 'wood')
    B.rohr([(1.8, 0, 0.75), (2.0, 0.1, 0.35), (2.35, 0.3, 0.03), (2.9, 0.2, 0.02), (3.3, 0.55, 0.02)], 0.018, 'tau', 4); B.export('ruderboot')

# ---------------------------------------------------------------- Portalring: Mitte (0, 0, 2), innen 2,72, außen 3,5; Achse = x, Vorderseite +x
def ring():
    B = Bau(21); r = B.r; C = V((0, 0, 2.0)); n = 17; a0, a1 = -0.78, math.pi + 0.78; d = (a1 - a0) / n
    for i in range(n):
        m = a0 + (i + 0.5) * d; key = i == n // 2; h = d / 2 * 0.965; ri, ro, t = 2.72 + r.uniform(-0.02, 0.02), 3.44 + r.uniform(-0.06, 0.1) + (0.26 if key else 0), 0.46 + r.uniform(-0.03, 0.04) + (0.1 if key else 0); bm = bmesh.new(); vs = []
        for x in (-t, t):
            for a, q in ((m - h, ri), (m - h * 0.0, ri), (m + h, ri), (m + h, ro), (m, ro + 0.03), (m - h, ro)): vs.append(bm.verts.new((x, math.cos(a) * q + r.uniform(-0.012, 0.012), math.sin(a) * q + r.uniform(-0.012, 0.012))))
        for f in ((5, 4, 3, 2, 1, 0), (6, 7, 8, 9, 10, 11), *[(k, (k + 1) % 6, (k + 1) % 6 + 6, k + 6) for k in range(6)]): bm.faces.new([vs[k] for k in f])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); sharp = [e for e in bm.edges if e.calc_face_angle(0) > 0.6]; bmesh.ops.bevel(bm, geom=sharp, offset=0.055, segments=1, affect='EDGES', profile=0.5)
        B.bm(bm, C + V((r.uniform(-0.03, 0.03), 0, 0)), None, ['stone', 'stone2', 'stone_dark'][(i * 5 + 1) % 3] if not key else 'stone')
    # eingelassenes Bronzeband innen und auf der Stirnseite
    for x in (0.2, -0.2): B.rohr([C + V((x, math.cos(a) * 2.715, math.sin(a) * 2.715)) for a in [a0 + (a1 - a0) * k / 40 for k in range(41)]], 0.035, 'gold', 4)
    for q, w in ((2.86, 0.02), (3.3, 0.02)): B.rohr([C + V((0.485, math.cos(a) * q, math.sin(a) * q)) for a in [a0 + (a1 - a0) * k / 44 for k in range(45)]], w, 'gold', 4)
    # Schwelle: flache, ausgetretene Platten; Sockelsteine an den Füßen
    for i in range(5): y = -1.56 + i * 0.78; B.stein((1.15, 0.75, 0.16), (r.uniform(-0.04, 0.04), y, 0.0), E3(0, 0, r.uniform(-0.04, 0.04)), ['stone2', 'stone_dark'][i % 2], 0.035, 0.012)
    for s in (1, -1): B.stein((1.35, 0.8, 0.62), (0, s * 2.72, 0.12), E3(0, 0, s * 0.08), 'stone_dark', 0.07, 0.03); B.stein((0.55, 0.5, 0.42), (0.72, s * 2.62, 0.14), E3(0.2, 0.3, s * 0.6), 'stone2', 0.07, 0.04); B.stein((0.34, 0.3, 0.26), (0.95, s * 2.1, 0.09), E3(0.4, 0.1, s), 'stone', 0.05, 0.03)
    B.export('ring')

# ---------------------------------------------------------------- Hort: Münzhügel mit Kelchen, Krone, Teller, Kerzenleuchter, Schwert, Steinen
def hort():
    B = Bau(33); r = B.r; f = lambda x, y: 0.62 * math.exp(-((x / 0.72) ** 2 + (y / 0.6) ** 2)) + 0.30 * math.exp(-(((x - 0.75) / 0.45) ** 2 + ((y + 0.2) / 0.42) ** 2)) + 0.03 * math.sin(x * 9) * math.sin(y * 8) - 0.05
    N, M = 7, 20; vs, fs = [(0, 0, f(0, 0))], []
    for j in range(1, N + 1):
        for i in range(M): a = i / M * TAU; q = j / N; x, y = 0.15 + math.cos(a) * 1.35 * q, math.sin(a) * 1.05 * q; vs.append((x, y, f(x, y)))
    for i in range(M): fs.append((0, 1 + i, 1 + (i + 1) % M))
    for j in range(N - 1):
        for i in range(M): a, b = 1 + j * M + i, 1 + j * M + (i + 1) % M; fs.append((a, a + M, b + M, b))
    B.add(vs, fs, 'gold')
    for i in range(100):
        a, q = r.uniform(0, TAU), math.sqrt(r.random()); x, y = 0.15 + math.cos(a) * 1.4 * q, math.sin(a) * 1.1 * q; e = 0.05; nx, ny = -(f(x + e, y) - f(x - e, y)) / (2 * e), -(f(x, y + e) - f(x, y - e)) / (2 * e); n = V((nx, ny, 1)).normalized() + V([r.uniform(-0.35, 0.35) for _ in range(3)]); Q = V((0, 0, 1)).rotation_difference(n.normalized()).to_matrix().to_4x4(); z = max(0.0, f(x, y)) + 0.012; R_ = r.uniform(0.045, 0.062)
        B.dreh([(R_, -0.009), (R_, 0.007), (0, 0.010)], 7, 'gold', at=(x, y, z), rot=Q)
    kelch = [(0, 0), (0.09, 0.0), (0.085, 0.02), (0.02, 0.05), (0.018, 0.14), (0.035, 0.16), (0.085, 0.21), (0.095, 0.32), (0.083, 0.32), (0.07, 0.22), (0, 0.19)]
    B.dreh(kelch, 9, 'gold', at=(-0.32, 0.12, 0.44), rot=E3(0.25, -0.2, 0)); B.dreh(kelch, 9, 'gold', at=(0.95, -0.55, 0.12), rot=E3(1.45, 0.2, 0.6))
    B.M = Matrix.Translation((0.12, -0.12, 0.60)) @ E3(0.18, 0.12, 0); B.dreh([(0.13, 0), (0.135, 0.07), (0.12, 0.07), (0.115, 0)], 14, 'gold') # Krone
    for i in range(7): a = i / 7 * TAU; B.dreh([(0.036, 0), (0.024, 0.06), (0, 0.12)], 4, 'gold', at=(math.cos(a) * 0.128, math.sin(a) * 0.128, 0.065), rot=E3(-math.sin(a) * 0.2, math.cos(a) * 0.2, 0)); B.dreh([(0, -0.02), (0.018, 0), (0, 0.02)], 5, ['rubin', 'saphir'][i % 2], at=(math.cos(a) * 0.136, math.sin(a) * 0.136, 0.035))
    B.M = Matrix()
    B.dreh([(0, 0), (0.12, 0.0), (0.2, 0.03), (0.21, 0.035), (0.12, 0.015), (0, 0.012)], 14, 'gold', at=(0.78, 0.28, 0.33), rot=E3(-0.7, 0.35, 0)); B.dreh([(0, 0), (0.12, 0.0), (0.2, 0.03), (0.21, 0.035), (0.12, 0.015), (0, 0.012)], 14, 'gold', at=(-0.72, -0.42, 0.2), rot=E3(0.8, -0.6, 0))
    B.M = Matrix.Translation((0.5, 0.05, 0.52)) @ E3(0.5, 0.35, 0.4); B.sweep([(0, 0, -0.35), (0, 0, 0.25)], (0, 1, 0), 0.055, 0.016, 'iron', fase=0.3); B.sweep([(-0.13, 0, 0.27), (0.13, 0, 0.27)], (0, 0, 1), 0.04, 0.045, 'gold'); B.stab((0, 0, 0.28), (0, 0, 0.44), 0.02, 0.02, 'leder', 6); B.dreh([(0, -0.035), (0.035, 0), (0, 0.035)], 7, 'gold', at=(0, 0, 0.46)); B.M = Matrix()
    for i in range(12): a, q = r.uniform(0, TAU), r.uniform(0.3, 1); x, y = 0.15 + math.cos(a) * 1.2 * q, math.sin(a) * 0.95 * q; k = r.uniform(0.035, 0.06); B.dreh([(0, -k), (k, 0), (k * 0.6, k * 0.5), (0, k * 0.55)], 6, ['rubin', 'smaragd', 'saphir'][i % 3], at=(x, y, max(0, f(x, y)) + 0.03), rot=E3(r.uniform(-1, 1), r.uniform(-1, 1), 0))
    B.rohr([(-0.6 + 0.09 * i, 0.55 - 0.1 * math.sin(i * 0.8), max(0, f(-0.6 + 0.09 * i, 0.55 - 0.1 * math.sin(i * 0.8))) + 0.03) for i in range(11)], 0.02, 'papier', 5); B.export('hort')

# ---------------------------------------------------------------- Anker mit Kette (liegt schräg, Schaft entlang x)
def anker():
    B = Bau(3); B.M = Matrix.Translation((0, 0, 0.42)) @ E3(0.35, 0.16, 0); B.sweep([(-1.0, 0, 0), (0, 0, 0), (1.05, 0, 0)], (0, 0, 1), [0.13, 0.12, 0.09], [0.13, 0.12, 0.09], 'iron', 0.25)
    B.sweep([(-0.45, math.sin(a) * 0.95, 0) if False else (-1.05 + 0.62 * (1 - math.cos(a)), math.sin(a) * 0.86, 0) for a in [-1.25 + 2.5 * k / 10 for k in range(11)]], (0, 0, 1), [0.05, 0.09, 0.11, 0.13, 0.15, 0.17, 0.15, 0.13, 0.11, 0.09, 0.05], 0.12, 'iron', 0.25)
    for s in (1, -1): x, y = -1.05 + 0.62 * (1 - math.cos(1.2)), s * math.sin(1.2) * 0.86; B.add([(x - 0.08, y - s * 0.24, 0.13), (x - 0.08, y - s * 0.24, -0.13), (x + 0.26, y + s * 0.03, 0), (x - 0.02, y - s * 0.02, 0.05), (x - 0.02, y - s * 0.02, -0.05)], [(0, 2, 3), (1, 4, 2), (0, 1, 2), (0, 3, 4, 1), (3, 2, 4)] if s > 0 else [(0, 3, 2), (1, 2, 4), (0, 2, 1), (0, 1, 4, 3), (3, 4, 2)], 'iron')
    B.stab((0.78, 0, -0.62), (0.78, 0, 0.62), 0.05, 0.05, 'wood_dark', 7); B.ring(0.13, 0.028, 'iron', at=(1.17, 0, 0), n=12, k=5); B.M = Matrix(); p = V((1.28, 0, 0.2)); a = 0.0
    for i in range(13): a += B.r.uniform(-0.45, 0.5); q = p + V((math.cos(a), math.sin(a), 0)) * 0.15; q.z = max(0.05, p.z - 0.07); c = (p + q) / 2; rot = Matrix.Translation(c) @ E3(0, 0, a) @ E3((i % 2) * 1.35 + 0.15, 0, 0) @ Matrix.Diagonal((1.35, 0.8, 1, 1)); B.M = rot; B.ring(0.085, 0.022, 'iron', n=8, k=4); p = q
    B.M = Matrix(); B.export('anker')

# ---------------------------------------------------------------- Leuchtfeuer: Steinsockel, Holzbock, Eisenkorb
def leuchtfeuer():
    B = Bau(12); r = B.r
    for j, (R, h, n) in enumerate(((0.95, 0.42, 9), (0.8, 0.38, 8), (0.66, 0.34, 7))):
        z = [0.12, 0.5, 0.85][j]
        for i in range(n): a = (i + 0.5 * j) / n * TAU; B.stein((0.42, TAU * R / n * 0.96, h), (math.cos(a) * R * 0.86, math.sin(a) * R * 0.86, z), E3(0, 0, a) @ E3(r.uniform(-0.05, 0.05), r.uniform(-0.05, 0.05), 0), ['stone', 'stone2', 'stone_dark'][(i + j) % 3], 0.05, 0.03)
        B.dreh([(0, z), (R * 0.8, z + h * 0.42)], 8, 'stone_dark')
    B.dreh([(0.62, 1.0), (0.62, 1.04), (0, 1.05)], 8, 'stone_dark')
    for k in range(4): a = k / 4 * TAU + 0.4; B.rohr([(math.cos(a) * 0.5, math.sin(a) * 0.5, 0.95), (math.cos(a) * 0.36, math.sin(a) * 0.36, 2.5)], [0.07, 0.055], 'wood', 6); b = a + TAU / 4; B.stab((math.cos(a) * 0.47, math.sin(a) * 0.47, 1.3), (math.cos(b) * 0.4, math.sin(b) * 0.4, 2.05), 0.03, 0.03, 'wood_dark', 5)
    B.ring(0.4, 0.035, 'tau', at=(0, 0, 2.3), n=12, k=5); B.dreh([(0, 2.46), (0.2, 2.48), (0.42, 2.62), (0.46, 2.64), (0.44, 2.66), (0, 2.6)], 12, 'iron')
    for k in range(10): a = k / 10 * TAU; B.sweep([(math.cos(a) * 0.43, math.sin(a) * 0.43, 2.62), (math.cos(a) * 0.52, math.sin(a) * 0.52, 2.86), (math.cos(a) * 0.55, math.sin(a) * 0.55, 3.12), (math.cos(a) * 0.62, math.sin(a) * 0.62, 3.22)], (math.cos(a), math.sin(a), 0), 0.045, 0.03, 'iron')
    B.ring(0.54, 0.025, 'iron', at=(0, 0, 2.98), n=16, k=5)
    for i in range(9): a = i * 2.4; q = 0.30 * math.sqrt(i / 9); B.stab((math.cos(a) * q * 1.3, math.sin(a) * q * 1.3, 2.68), (-math.cos(a) * 0.28, -math.sin(a) * 0.28, 2.95 + 0.1 * r.random()), 0.05, 0.035, ['coal', 'wood_dark'][i % 2], 5)
    B.dreh([(0.22, 2.8), (0.12, 3.4), (0, 3.95)], 5, 'flame'); B.export('leuchtfeuer')

# ---------------------------------------------------------------- Treibholz: gebleichter Ast mit Stümpfen (3 m)
def treibholz():
    B = Bau(4); r = B.r; pts = [V((-1.5, 0, 0.16)), V((-0.9, 0.12, 0.17)), V((-0.2, 0.05, 0.22)), V((0.5, -0.14, 0.30)), V((1.0, -0.1, 0.5)), V((1.45, 0.12, 0.82))]; B.rohr(pts, [0.17, 0.19, 0.165, 0.13, 0.085, 0.03], 'treib', 8)
    for a, b, c, q in ((pts[1], (-0.75, 0.55, 0.42), (-0.5, 0.85, 0.75), 0.09), (pts[2], (0.0, -0.45, 0.36), (0.3, -0.8, 0.3), 0.08), (pts[3], (0.75, 0.2, 0.62), (0.8, 0.45, 1.0), 0.07), (pts[4], (1.2, -0.4, 0.62), (1.5, -0.55, 0.9), 0.045)): B.rohr([a, b, c], [q, q * 0.7, q * 0.2], 'treib', 6)
    for k in range(6): a = k / 6 * TAU; B.rohr([(-1.42, 0, 0.16), (-1.62, math.cos(a) * 0.24, 0.2 + math.sin(a) * 0.2), (-1.78 - 0.1 * r.random(), math.cos(a) * 0.45, max(0.04, 0.22 + math.sin(a) * 0.4))], [0.1, 0.06, 0.015], 'treib', 5)
    B.export('treibholz')

# ---------------------------------------------------------------- Strandgut: Jakobsmuscheln, Schnecke, Seestern
def strandgut():
    B = Bau(6); r = B.r
    def jakob(at, k, rot, m):
        n = 9; vs, fs = [(0, 0, 0.01)], []
        for j in (1, 2, 3):
            for i in range(n + 1): a = -1.15 + 2.3 * i / n; q = k * j / 3 * (1 - 0.06 * (i % 2) * (j == 3)); vs.append((math.cos(a) * q, math.sin(a) * q, k * (0.30 * math.sin(j / 3 * 2.5) + (0.05 if i % 2 else 0) * j / 3)))
        for i in range(n): fs.append((0, 1 + i, 2 + i))
        for j in range(2):
            for i in range(n): a = 1 + j * (n + 1) + i; fs.append((a, a + n + 1, a + n + 2, a + 1))
        B.M = Matrix.Translation(at) @ rot; B.add(vs, fs, m); B.add([(-0.02 * k, -0.3 * k, 0.0), (0.18 * k, -0.24 * k, 0.05 * k), (0.18 * k, 0.24 * k, 0.05 * k), (-0.02 * k, 0.3 * k, 0.0)], [(0, 1, 2, 3)], m); B.M = Matrix()
    jakob((0, 0, 0), 0.15, E3(0, -0.1, 0.4), 'muschel'); jakob((0.42, 0.2, 0), 0.11, E3(0, -0.15, 2.4), 'muschel2'); jakob((-0.35, 0.3, 0), 0.09, E3(0.1, 0, 4), 'muschel'); jakob((0.1, -0.42, 0), 0.08, E3(0, -0.1, 5.2), 'muschel2')
    pts = [V((-0.35 + 0.05 * math.cos(a) * (1 - a / 19) - 0.012 * a, -0.25 + 0.06 * math.sin(a) * (1 - a / 19), 0.055 + 0.05 * math.cos(a * 1.0 + 1.5) * (1 - a / 19))) for a in [i * 0.62 for i in range(28)]]; B.rohr(pts, [0.05 * (1 - i / 29) + 0.006 for i in range(28)], 'muschel', 6)
    vs, fs = [(0, 0, 0.045)], []
    for i in range(10): a = i / 10 * TAU; q = 0.19 if i % 2 == 0 else 0.065; vs.append((math.cos(a) * q, math.sin(a) * q, 0.008 if i % 2 == 0 else 0.02))
    for i in range(10): fs.append((0, 1 + i, 1 + (i + 1) % 10))
    B.M = Matrix.Translation((0.55, -0.3, 0.004)) @ E3(0, 0, 0.3); B.add(vs, fs, 'stern'); B.M = Matrix(); B.export('strandgut')

# ---------------------------------------------------------------- Emils Posttasche mit Briefen
def posttasche():
    B = Bau(9); r = B.r; B.M = E3(0, -0.12, 0); B.stein((0.24, 0.62, 0.40), (0, 0, 0.21), None, 'leder', 0.055, 0.012); B.sweep([(-0.13, 0, 0.36), (-0.06, 0, 0.445), (0.06, 0, 0.445), (0.15, 0, 0.38), (0.165, 0, 0.22), (0.17, 0, 0.15)], [(-1, 0, 0.6), (-0.4, 0, 1), (0.4, 0, 1), (1, 0, 0.5), (1, 0, 0), (1, 0, 0)], 0.60, 0.02, 'leder', 0)
    for s in (1, -1): B.sweep([(0.175, s * 0.17, 0.33), (0.185, s * 0.17, 0.1)], (1, 0, 0), 0.05, 0.015, 'wood_dark', 0); B.stein((0.02, 0.07, 0.06), (0.195, s * 0.17, 0.17), None, 'gold', 0.008, 0)
    B.M = Matrix(); B.rohr([(-0.02, 0.32, 0.36), (-0.1, 0.5, 0.25), (-0.1, 0.62, 0.03), (0.15, 0.7, 0.02), (0.35, 0.5, 0.02), (0.42, 0.15, 0.02)], 0.02, 'leder', 4)
    for i in range(6): x, y, a = 0.38 + 0.3 * r.random(), -0.45 + 0.18 * i + 0.05 * r.random(), r.uniform(0, 3); B.M = Matrix.Translation((x, y, 0.012 + 0.006 * i)) @ E3(r.uniform(-0.05, 0.05), 0, a); B.stein((0.2, 0.13, 0.012), (0, 0, 0), None, 'papier', 0.003, 0); B.dreh([(0.018, 0.005), (0.016, 0.014), (0, 0.015)], 7, 'siegel')
    for i in range(3): B.M = Matrix.Translation((-0.02 + 0.03 * i, -0.12 + 0.13 * i, 0.44)) @ E3(0.1 * i - 0.1, 0.25, 0.15 * i); B.stein((0.012, 0.14, 0.22), (0, 0, 0), None, 'papier', 0.003, 0)
    B.M = Matrix(); B.export('posttasche')

COL['treib'] = 0x9a8f7c
for f in (wrack, ruderboot, ring, hort, anker, leuchtfeuer, treibholz, strandgut, posttasche):
    if not ONLY or f.__name__ in ONLY: f()
