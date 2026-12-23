"""Modelle für die drei Gewölbe: Weinkeller, Wachstube, Schreibstube.

Aufruf:  /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python blender/gewoelbe.py -- <zielordner>
Koordinaten in Blender (Z oben, Vorderseite −Y); der Export dreht nach three.js (Vorderseite +z). Meter.
Materialnamen wood, wood2, wood_dark, iron, stone, stone2, stone_dark, gold, wax, coal bekommen im Spiel Maserung, alle anderen Namen werden Stoff in ihrer Farbe.
"""
import bpy, math, os, random, sys
from mathutils import Matrix, Vector, Euler

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'blender')
PI = math.pi; TAU = 2 * PI
COL = dict(wood=0x6f5236, wood2=0x5b432c, wood_dark=0x402d1d, iron=0x3d4048, stone=0x8d8f90, stone2=0x777a7d, stone_dark=0x585a5d, gold=0xd2a144, wax=0xe6dabd, coal=0x1c1512,
           most=0x4a0f1c, glas_g=0x24452c, glas_b=0x3a2412, glas_h=0x5d7a48, papier=0xd9c9a0, papier2=0xc4b081, siegel=0x8e1c1c, leder=0x5a3420, leder_d=0x38200f, stroh=0x9c8248, decke=0x6b2020, decke2=0x2c3c5c, leinen=0xa89a7c, sack=0x8a7450, sack2=0x74603f,
           apfel=0x9a2c1e, apfel2=0x8a8a2c, meer=0x2f5f78, land=0xa58a4e, dunkel=0x100c0a, tinte=0x0c1020, feder=0xe8e2d2,
           b1=0x6d1f1c, b2=0x1f4a34, b3=0x22365e, b4=0x8a6a2c, b5=0x4b2c1a, b6=0xb7a582, b7=0x4a2350, b8=0x2d5558)

def lin(h):
    return tuple((v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in (((h >> s) & 255) / 255 for s in (16, 8, 0)))
_m = {}
def mat(n):
    if n not in _m:
        m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes.get('Principled BSDF'); b.inputs['Base Color'].default_value = (*lin(COL[n]), 1); b.inputs['Roughness'].default_value = 0.85; _m[n] = m
    return _m[n]

class Bau:  # sammelt Teile: Eckpunkte, Flächen, Material je Fläche
    def __init__(s): s.v, s.f, s.mi, s.names, s.M = [], [], [], [], Matrix()
    def idx(s, n):
        if n not in s.names: s.names.append(n)
        return s.names.index(n)
    def add(s, vs, fs, m, T=None):
        A = s.M @ (T or Matrix()); b = len(s.v); s.v += [tuple(A @ Vector(v)) for v in vs]
        for i, f in enumerate(fs): s.f.append(tuple(b + k for k in f)); s.mi.append(s.idx(m if isinstance(m, str) else m[i]))
    # Quader mit gefasten Kanten; (x, y, z) = Mitte; top = Verjüngung oben (kx, ky)
    def box(s, w, d, h, x=0, y=0, z=0, m='wood', rot=(0, 0, 0), bev=0.012, top=(1, 1), skip=''):
        X, Y, Z = w / 2, d / 2, h / 2; b = min(bev, X * 0.6, Y * 0.6, Z * 0.6); T = Matrix.Translation((x, y, z)) @ Euler(rot).to_matrix().to_4x4()
        k = lambda sz: top if sz > 0 else (1, 1)
        if b <= 0:
            vs = [(sx * X * k(sz)[0], sy * Y * k(sz)[1], sz * Z) for sz in (-1, 1) for sy in (-1, 1) for sx in (-1, 1)]
            F = {'z': (0, 2, 3, 1), 'Z': (4, 5, 7, 6), 'y': (0, 1, 5, 4), 'Y': (2, 6, 7, 3), 'x': (0, 4, 6, 2), 'X': (1, 3, 7, 5)}
            return s.add(vs, [f for q, f in F.items() if q not in skip], m, T)
        vs, id3 = [], {}
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    kx, ky = k(sz)
                    for ax in range(3):
                        p = [sx * (X * kx - b), sy * (Y * ky - b), sz * (Z - b)]; p[ax] += (sx, sy, sz)[ax] * b; id3[(sx, sy, sz, ax)] = len(vs); vs.append(tuple(p))
        fs = []; q = lambda *a: fs.append([id3[t] for t in a])
        for ax in range(3):
            o = [i for i in range(3) if i != ax]
            for sg in (-1, 1):
                c = []
                for (u, v) in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                    t = [0, 0, 0]; t[ax] = sg; t[o[0]] = u; t[o[1]] = v; c.append((*t, ax))
                q(*c)
            for u in (-1, 1):
                for v in (-1, 1):  # Kante längs ax
                    a, bb = [0, 0, 0], [0, 0, 0]; a[ax], bb[ax] = -1, 1
                    for t in (a, bb): t[o[0]] = u; t[o[1]] = v
                    q((*a, o[0]), (*bb, o[0]), (*bb, o[1]), (*a, o[1]))
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1): q(*[(sx, sy, sz, i) for i in range(3)])
        # Umlaufsinn nach außen
        out = []
        for f in fs:
            P = [Vector(vs[i]) for i in f]; n = (P[1] - P[0]).cross(P[2] - P[0]); c = sum(P, Vector()) / len(P); out.append(f if n.dot(c) > 0 else f[::-1])
        s.add(vs, out, m, T)
    # Rotationskörper um die lokale Z-Achse; prof = [(r, z), …]; m = Name oder Funktion (i, k) -> Name
    def lathe(s, prof, n, m='wood', x=0, y=0, z=0, rot=(0, 0, 0), a0=0.0, close=True, sweep=TAU, sx=1, sy=1):
        T = Matrix.Translation((x, y, z)) @ Euler(rot).to_matrix().to_4x4(); vs = []; full = sweep > 6.28; nn = n if full else n + 1
        for r, h in prof:
            for i in range(nn): a = a0 + sweep * i / n; vs.append((math.cos(a) * r * sx, math.sin(a) * r * sy, h))
        fs, ms = [], []
        for k in range(len(prof) - 1):
            for i in range(n):
                j = (i + 1) % nn; fs.append((k * nn + i, k * nn + j, (k + 1) * nn + j, (k + 1) * nn + i)); ms.append(m if isinstance(m, str) else m(i, k))
        if close and full:
            for k, rev in ((0, True), (len(prof) - 1, False)):
                if prof[k][0] > 0.003: f = tuple(k * nn + i for i in range(n)); fs.append(f[::-1] if rev else f); ms.append(m if isinstance(m, str) else m(0, k))
        s.add(vs, fs, ms, T)
    def cyl(s, r, h, x=0, y=0, z=0, m='wood', rot=(0, 0, 0), n=8, r2=None): s.lathe([(r, -h / 2), (r if r2 is None else r2, h / 2)], n, m, x, y, z, rot)
    def stab(s, a, b, r, m='wood', n=6):  # runder Stab von a nach b
        a, b = Vector(a), Vector(b); d = b - a; T = Matrix.Translation(a) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4(); vs = [(math.cos(TAU * i / n) * r, math.sin(TAU * i / n) * r, z) for z in (0, d.length) for i in range(n)]
        s.add(vs, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n))[::-1], tuple(range(n, 2 * n))], m, T)
    def ring(s, R, r, x=0, y=0, z=0, m='iron', rot=(0, 0, 0), n=16, k=5):
        T = Matrix.Translation((x, y, z)) @ Euler(rot).to_matrix().to_4x4(); vs = [((R + r * math.cos(TAU * j / k)) * math.cos(TAU * i / n), (R + r * math.cos(TAU * j / k)) * math.sin(TAU * i / n), r * math.sin(TAU * j / k)) for i in range(n) for j in range(k)]
        s.add(vs, [(i * k + j, ((i + 1) % n) * k + j, ((i + 1) % n) * k + (j + 1) % k, i * k + (j + 1) % k) for i in range(n) for j in range(k)], m, T)
    def kugel(s, r, x, y, z, m, sx=1, sy=1, sz=1, n=8, k=5, rot=(0, 0, 0), jit=0.0, seed=1):
        R = random.Random(seed); vs = [(0, 0, -r * sz)]
        for j in range(1, k):
            t = -PI / 2 + PI * j / k
            for i in range(n): q = r * (1 + (R.random() - 0.5) * jit); a = TAU * (i + 0.5 * (j % 2)) / n; vs.append((math.cos(a) * math.cos(t) * q * sx, math.sin(a) * math.cos(t) * q * sy, math.sin(t) * q * sz))
        vs.append((0, 0, r * sz)); fs = [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)]
        for j in range(k - 2):
            for i in range(n):
                a, b = 1 + j * n + i, 1 + j * n + (i + 1) % n; c, d = a + n, b + n; fs += [(a, b, c), (b, d, c)] if (j + 1) % 2 == 0 else [(a, b, d), (a, d, c)]
        o = 1 + (k - 2) * n; fs += [(len(vs) - 1, o + i, o + (i + 1) % n) for i in range(n)]
        s.add(vs, fs, m, Matrix.Translation((x, y, z)) @ Euler(rot).to_matrix().to_4x4())
    def prism(s, pts, d, m, T=None):  # Umriss in x/z (gegen den Uhrzeigersinn von vorn), Tiefe d nach hinten
        n = len(pts); vs = [(x, -d / 2, z) for x, z in pts] + [(x, d / 2, z) for x, z in pts]
        s.add(vs, [tuple(range(n)), tuple(range(n, 2 * n))[::-1]] + [((i + 1) % n, i, n + i, n + (i + 1) % n) for i in range(n)], m, T)
    def fertig(s, name):
        for o in list(bpy.data.objects): bpy.data.objects.remove(o)
        me = bpy.data.meshes.new(name); me.from_pydata(s.v, [], s.f)
        for n in s.names: me.materials.append(mat(n))
        for p, i in zip(me.polygons, s.mi): p.material_index = i; p.use_smooth = False
        me.update(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); o.select_set(True); bpy.context.view_layer.objects.active = o
        tris = sum(len(f) - 2 for f in s.f); bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, f'gewoelbe_{name}.glb'), export_format='GLB', use_selection=True, export_yup=True, export_normals=True)
        print(f'MODELL {name}: {tris} Dreiecke')
R = random.Random(11)

def kerze(b, x, y, z, h=0.16, r=0.026):  # Docht oben; Flamme setzt das Spiel
    b.lathe([(r * 1.5, 0), (r * 1.25, 0.012), (r, 0.03), (r * 0.96, h - 0.01), (r * 0.75, h), (0.004, h - 0.006)], 7, 'wax', x, y, z, close=False)
    b.stab((x + r * 0.9, y, z + h - 0.02), (x + r * 1.05, y, z + h * 0.45), r * 0.28, 'wax', 4); b.stab((x, y, z + h - 0.01), (x, y, z + h + 0.018), 0.003, 'coal', 3)

# ------------------------------------------------ großes Lagerfass, Achse in Blickrichtung
def fass():
    b = Bau(); n = 22; L = 1.72; zc = 1.13; ry = (PI / 2, 0, 0); prof = []
    for i in range(9): t = i / 8 * 2 - 1; prof.append((0.80 + 0.17 * (1 - t * t) ** 0.8, t * L / 2))
    b.lathe(prof, n, lambda i, k: ('wood', 'wood2', 'wood')[(i * 7 // 3) % 3], 0, 0, zc, ry, close=False)
    for t, w in ((-0.93, 0.09), (-0.62, 0.08), (-0.3, 0.075), (0.3, 0.075), (0.62, 0.08), (0.93, 0.09)):
        r = lambda q: 0.80 + 0.17 * max(0, 1 - q * q) ** 0.8; q0, q1 = t - w / L, t + w / L; b.lathe([(r(q0) + 0.002, q0 * L / 2), (r(q0) + 0.02, q0 * L / 2), (r(q1) + 0.02, q1 * L / 2), (r(q1) + 0.002, q1 * L / 2)], n, 'iron', 0, 0, zc, ry, close=False)
    for s in (1, -1):  # Böden: Bretter, eingelassen
        y = -s * (L / 2 - 0.07); rr = 0.80
        b.lathe([(rr + 0.004, 0), (rr - 0.045, 0), (rr - 0.045, -0.08)], n, 'wood2', 0, -s * L / 2, zc, (PI / 2 * s, 0, 0), close=False)
        if s < 0: b.lathe([(0.001, 0), (rr - 0.03, 0)], n, 'wood_dark', 0, y, zc, (-PI / 2, 0, 0), close=False); continue
        m = 7; bw = 2 * (rr - 0.04) / m
        for i in range(m):
            x0 = -(rr - 0.04) + bw * i + 0.004; x1 = x0 + bw - 0.008; h = lambda x: math.sqrt(max(0.0001, (rr - 0.03) ** 2 - x * x)); xs = [x0, (x0 + x1) / 2, x1]; pts = [(x, zc - h(x)) for x in xs] + [(x, zc + h(x)) for x in xs[::-1]]
            b.prism(pts, 0.05 + 0.008 * (i % 2), ('wood', 'wood2')[i % 2], Matrix.Translation((0, y + 0.02, 0)))
        b.box(1.40, 0.06, 0.17, 0, y - 0.03, zc + 0.08, 'wood_dark', bev=0.02)
        for x in (-0.55, 0, 0.55): b.cyl(0.022, 0.03, x, y - 0.065, zc + 0.08, 'iron', (PI / 2, 0, 0), 6)
        b.box(0.36, 0.05, 0.44, 0, y - 0.02, zc - 0.42, 'wood_dark', bev=0.02); b.box(0.44, 0.04, 0.07, 0, y - 0.05, zc - 0.36, 'iron', bev=0.01)
        b.lathe([(0.035, 0), (0.035, 0.05), (0.022, 0.06), (0.022, 0.2), (0.03, 0.205), (0.03, 0.235), (0.012, 0.24)], 8, 'gold', 0, y - 0.04, zc - 0.5, (PI / 2, 0, 0)); b.stab((0, y - 0.21, zc - 0.5), (0, y - 0.225, zc - 0.6), 0.016, 'gold', 6); b.box(0.09, 0.02, 0.025, 0, y - 0.17, zc - 0.44, 'gold', bev=0.005); b.stab((0, y - 0.17, zc - 0.5), (0, y - 0.17, zc - 0.44), 0.01, 'gold', 5)
    for y in (-0.55, 0.55):  # Lagerbock mit Sattel
        pts = [(-0.95, 0), (0.95, 0), (0.95, 0.2)]; 
        for i in range(9): a = -PI / 2 + (4 - i) / 4 * 0.86; pts.append((math.cos(a) * 0.93, zc + math.sin(a) * 0.93))
        pts.append((-0.95, 0.2)); b.prism(pts, 0.17, 'wood_dark', Matrix.Translation((0, y, 0)))
    for x in (-0.72, 0.72): b.box(0.16, 1.62, 0.14, x, 0, 0.07, 'wood2', bev=0.02)
    b.lathe([(0.05, 0), (0.045, 0.06)], 8, 'wood_dark', 0, 0, zc + 0.955)
    b.fertig('fass')

# ------------------------------------------------ Weinpresse
def presse():
    b = Bau()
    b.lathe([(0.80, 0.30), (0.86, 0.32), (0.88, 0.46), (0.82, 0.46), (0.80, 0.38), (0.001, 0.37)], 18, lambda i, k: 'wood2' if i % 2 else 'wood', close=False); b.lathe([(0.885, 0.36), (0.9, 0.36), (0.9, 0.41), (0.885, 0.41)], 18, 'iron', close=False)
    b.lathe([(0.78, 0.385), (0.001, 0.39)], 18, 'most', close=False)
    for a in range(4): t = a * PI / 2 + PI / 4; b.box(0.17, 0.17, 0.34, math.cos(t) * 0.6, math.sin(t) * 0.6, 0.17, 'wood_dark', (0, 0, t), 0.025)
    for i in range(24):  # Korb aus Latten
        t = TAU * i / 24; b.box(0.034, 0.115, 0.78, math.cos(t) * 0.53, math.sin(t) * 0.53, 0.80, 'wood' if i % 3 else 'wood2', (0, 0, t), 0.01)
    for z in (0.52, 0.80, 1.08): b.lathe([(0.552, z), (0.566, z), (0.566, z + 0.05), (0.552, z + 0.05)], 24, 'iron', close=False)
    b.lathe([(0.49, 0.6), (0.49, 1.02), (0.4, 1.1), (0.001, 1.13)], 16, 'most', close=False)
    b.lathe([(0.45, 1.12), (0.45, 1.2), (0.42, 1.22), (0.001, 1.22)], 16, 'wood_dark')
    for y in (-0.16, 0.16): b.box(0.8, 0.13, 0.13, 0, y, 1.28, 'wood2', bev=0.02)
    b.box(0.3, 0.5, 0.12, 0, 0, 1.40, 'wood_dark', bev=0.02)
    for s in (-1, 1):  # Ständer
        b.box(0.2, 0.24, 2.36, s * 0.98, 0, 1.18, 'wood_dark', bev=0.03); b.box(0.24, 0.72, 0.16, s * 0.98, 0, 0.08, 'wood_dark', bev=0.03)
        for q in (-1, 1): b.stab((s * 0.98, q * 0.32, 0.14), (s * 0.98, q * 0.1, 0.72), 0.045, 'wood2', 6)
    b.box(2.42, 0.34, 0.3, 0, 0, 2.24, 'wood', bev=0.045); b.box(2.2, 0.26, 0.12, 0, 0, 2.03, 'wood_dark', bev=0.02)
    for s in (-1, 1): b.box(0.06, 0.38, 0.34, s * 0.76, 0, 2.24, 'iron', bev=0.01)
    z = 1.42  # Spindel mit Gewinde
    while z < 2.86: b.lathe([(0.068, 0), (0.095, 0.03), (0.095, 0.045), (0.068, 0.075)], 10, 'wood2', 0, 0, z, close=False); z += 0.075
    b.lathe([(0.12, 2.86), (0.15, 2.9), (0.15, 3.04), (0.09, 3.1), (0.001, 3.11)], 10, 'wood_dark')
    b.lathe([(0.13, 1.46), (0.15, 1.5), (0.15, 1.62), (0.12, 1.66)], 10, 'wood_dark'); b.stab((-0.78, -0.24, 1.56), (0.78, 0.24, 1.56), 0.035, 'wood', 7)
    b.box(0.17, 0.34, 0.06, 0, -0.98, 0.37, 'wood_dark', (0.18, 0, 0), 0.015)  # Ausguss
    b.lathe([(0.17, 0), (0.22, 0.3), (0.195, 0.3), (0.185, 0.24), (0.001, 0.24)], 12, lambda i, k: 'most' if k > 2 else ('wood' if i % 2 else 'wood2'), 0, -1.16, 0); b.ring(0.205, 0.012, 0, -1.16, 0.2, 'iron', n=12, k=4); b.ring(0.18, 0.012, 0, -1.16, 0.07, 'iron', n=12, k=4)
    b.fertig('presse')

# ------------------------------------------------ Flaschenregal mit Rautenfächern
def flaschen():
    b = Bau(); W, H, D = 2.3, 1.42, 0.42
    for s in (-1, 1): b.box(0.09, D, H, s * (W / 2 - 0.045), 0, H / 2, 'wood_dark', bev=0.015)
    b.box(W + 0.12, D + 0.08, 0.075, 0, -0.01, H + 0.035, 'wood', bev=0.02); b.box(W - 0.1, D, 0.09, 0, 0, 0.1, 'wood_dark', bev=0.012); b.box(W - 0.1, 0.02, H - 0.1, 0, D / 2 - 0.02, H / 2, 'dunkel', bev=0)
    for i in (1, 2): b.box(0.05, D - 0.02, H - 0.12, -W / 2 + W * i / 3, 0, H / 2 + 0.05, 'wood_dark', bev=0.01)
    c = W / 3; h0, h1 = 0.145, H
    for i in range(3):  # Kreuzbretter
        cx = -W / 2 + c * (i + 0.5); L = math.hypot(c - 0.07, h1 - h0); a = math.atan2(h1 - h0, c - 0.07)
        for s in (-1, 1): b.box(L - 0.03, D - 0.03, 0.028, cx, -0.004 * s, (h0 + h1) / 2, 'wood2', (0, s * a, 0), 0.006)
        rr = 0.047
        def lage(px, pz, k): 
            m = ('glas_g', 'glas_b', 'glas_g', 'glas_h')[k % 4]; y = -0.16 + 0.03 * R.random()
            b.lathe([(rr * 0.7, 0.0), (rr, 0.012), (rr, 0.2), (0.018, 0.27), (0.016, 0.33)], 7, m, px, y, pz, (-PI / 2, 0, 0), close=False); b.lathe([(0.001, 0.02), (rr * 0.72, 0.0)], 7, 'dunkel' if k % 5 else 'siegel', px, y, pz, (-PI / 2, 0, 0), close=False)
        k = i * 5
        for row in range(3):  # unten: Haufen auf dem Kreuz
            for j in range(3 - row): 
                if R.random() < 0.88: lage(cx + (j - (2 - row) / 2) * 0.1 , (h0 + h1) / 2 + 0.115 + row * 0.088 + abs(j - (2 - row) / 2) * 0.02, k); k += 1
        for row in range(3):
            for j in range(4 - row):
                if R.random() < 0.85 and row < 3: lage(cx + (j - (3 - row) / 2) * 0.1, h0 + 0.05 + row * 0.088, k); k += 1
        for s in (-1, 1):
            for row in range(3):
                for j in range(1 + (row < 2)): 
                    if R.random() < 0.85: lage(cx + s * (c / 2 - 0.09 - j * 0.1), (h0 + h1) / 2 - 0.13 + row * 0.092 + j * 0.0, k); k += 1
    # oben: Krug, Korb, zwei stehende Flaschen
    top = H + 0.075; b.lathe([(0.07, 0), (0.115, 0.05), (0.12, 0.13), (0.06, 0.22), (0.075, 0.27), (0.06, 0.262)], 11, 'leder', -0.78, 0, top); b.ring(0.055, 0.013, -0.655, 0, top + 0.16, 'leder', (PI / 2, 0, 0), 9, 4)
    for x, y, m in ((0.55, 0.05, 'glas_g'), (0.68, -0.06, 'glas_b'), (0.8, 0.06, 'glas_h')): b.lathe([(0.045, 0), (0.048, 0.18), (0.017, 0.24), (0.016, 0.31), (0.021, 0.312), (0.02, 0.33)], 8, m, x, y, top)
    b.fertig('flaschen')

# ------------------------------------------------ Kamin mit Haube (Rückseite y = 0, ragt nach −y)
def kamin():
    b = Bau(); W = 2.5
    b.box(W + 0.5, 1.25, 0.14, 0, -0.62, 0.07, 'stone_dark', bev=0.03)
    for i in range(6): b.box((W + 0.5) / 6 - 0.012, 0.34, 0.03, -(W + 0.5) / 2 + (W + 0.5) / 6 * (i + 0.5), -1.07, 0.152, 'stone' if i % 2 else 'stone2', bev=0.01)
    b.box(W - 0.6, 0.1, 1.5, 0, -0.06, 0.85, 'coal', bev=0)
    for s in (-1, 1):
        z = 0.14; k = 0
        for h in (0.34, 0.3, 0.36, 0.3): b.box(0.42 + 0.03 * (k % 2), 0.72, h - 0.012, s * (W / 2 - 0.21), -0.36, z + h / 2, ('stone', 'stone2')[(k + (s > 0)) % 2], bev=0.03); z += h; k += 1
        b.lathe([(0.15, 0.14), (0.15, 0.22), (0.115, 0.28), (0.1, 0.32), (0.095, 1.18), (0.12, 1.22), (0.155, 1.32), (0.165, 1.44)], 12, 'stone', s * (W / 2 - 0.16), -0.86, 0)
        b.box(0.36, 1.0, 0.16, s * (W / 2 - 0.17), -0.52, 1.52, 'stone2', bev=0.035)
    n = 9  # Sturz aus Keilsteinen
    for i in range(n):
        x = -(W - 0.7) / 2 + (W - 0.7) / n * (i + 0.5); u = x / (W / 2); t = 0.36 + (0.08 if i == n // 2 else 0); b.box((W - 0.7) / n - 0.01, 0.5 + (0.08 if i == n // 2 else 0), t, x, -0.62, 1.60 + (0.0 if i != n // 2 else -0.02), ('stone2', 'stone')[i % 2], (0, u * 0.12, 0), 0.02)
    b.box(W + 0.34, 1.16, 0.15, 0, -0.58, 1.855, 'wood_dark', bev=0.035); b.box(W + 0.46, 1.22, 0.05, 0, -0.60, 1.955, 'wood', bev=0.012)
    z = 1.98; k = 0; H = 4.35  # Haube: schmaler werdende Steinlagen
    while z < H - 0.02:
        h = min(0.29, H - z); f = lambda q: max(0, min(1, (q - 1.98) / 1.5)); w0 = W + 0.1 - 1.25 * f(z) ** 0.85; w1 = W + 0.1 - 1.25 * f(z + h) ** 0.85; d0 = 1.0 - 0.36 * f(z); d1 = 1.0 - 0.36 * f(z + h); m = 5 if k % 2 else 4
        for i in range(m):
            a0, a1 = i / m - 0.5, (i + 1) / m - 0.5; g = 0.006; vs = []
            for (w, d, zz) in ((w0, d0, z + g), (w1, d1, z + h - g)): vs += [(a0 * w + g, -d, zz), (a1 * w - g, -d, zz), (a1 * w - g, 0, zz), (a0 * w + g, 0, zz)]
            b.add(vs, [(0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 7), (4, 5, 6, 7), (0, 3, 2, 1)], ('stone', 'stone2', 'stone')[(i + k * 2) % 3])
        z += h; k += 1
    for s in (-1, 1): b.stab((s * 0.42, -1.0, 0.16), (s * 0.42, -1.0, 0.5), 0.02, 'iron', 6); b.kugel(0.04, s * 0.42, -1.0, 0.53, 'iron', n=7, k=4); b.stab((s * 0.42, -1.0, 0.27), (s * 0.42, -0.35, 0.27), 0.017, 'iron', 5); b.stab((s * 0.42, -0.35, 0.27), (s * 0.42, -0.35, 0.14), 0.017, 'iron', 5)
    for (x0, y0, z0, x1, y1, z1, r, m) in ((-0.62, -0.72, 0.35, 0.6, -0.66, 0.36, 0.085, 'wood2'), (-0.55, -0.5, 0.35, 0.62, -0.48, 0.34, 0.075, 'wood_dark'), (-0.5, -0.62, 0.5, 0.45, -0.52, 0.47, 0.07, 'wood'), (-0.2, -0.86, 0.22, 0.3, -0.42, 0.62, 0.05, 'wood2')): b.stab((x0, y0, z0), (x1, y1, z1), r, m, 7)
    # auf dem Sims: Krüge, Bücher, Kerzenständer
    t = 1.98; b.lathe([(0.05, 0), (0.08, 0.05), (0.075, 0.13), (0.045, 0.17), (0.055, 0.2)], 9, 'gold', -0.98, -1.0, t); b.lathe([(0.055, 0), (0.06, 0.12), (0.055, 0.125)], 9, 'leder', -0.76, -1.04, t); b.ring(0.035, 0.009, -0.69, -1.04, t + 0.065, 'leder', (PI / 2, 0, 0), 8, 4)
    b.box(0.2, 0.14, 0.05, 0.55, -1.06, t + 0.025, 'b2', bev=0.006); b.box(0.17, 0.13, 0.045, 0.56, -1.06, t + 0.073, 'b1', (0, 0, 0.2), bev=0.006)
    for x in (-0.3, 0.98): b.lathe([(0.06, 0), (0.06, 0.012), (0.015, 0.03), (0.02, 0.08), (0.045, 0.1), (0.045, 0.112)], 9, 'gold', x, -1.05, t); kerze(b, x, -1.05, t + 0.11, 0.17)
    b.fertig('kamin')

# ------------------------------------------------ Waffenständer (Rückseite y = 0)
def waffen():
    b = Bau(); W = 2.0
    for s in (-1, 1): b.box(0.1, 0.1, 1.55, s * W / 2, -0.12, 0.78, 'wood_dark', bev=0.02); b.box(0.12, 0.5, 0.1, s * W / 2, -0.24, 0.05, 'wood_dark', bev=0.02)
    b.box(W + 0.24, 0.13, 0.11, 0, -0.17, 1.42, 'wood', bev=0.02); b.box(W, 0.3, 0.08, 0, -0.28, 0.24, 'wood2', bev=0.015); b.box(W, 0.05, 0.16, 0, -0.44, 0.3, 'wood', bev=0.012)
    def stange(x, h, kopf):
        y0, y1 = -0.34, -0.2; k = (1.42 - 0.28) ; dy = (y1 - y0) / k; yy = lambda z: y0 + (z - 0.28) * dy; b.stab((x, yy(0.28), 0.28), (x, yy(h), h), 0.021, 'wood2', 7)
        T = Matrix.Translation((x, yy(h), h)); 
        if kopf == 'axt':
            b.prism([(-0.015, -0.2), (0.015, -0.2), (0.02, 0.12), (0.0, 0.52), (-0.02, 0.12)], 0.03, 'iron', T)
            b.prism([(0.01, -0.1), (0.12, -0.16), (0.24, -0.26), (0.29, -0.08), (0.27, 0.12), (0.2, 0.28), (0.11, 0.1), (0.01, 0.06)], 0.024, 'iron', T); b.prism([(-0.01, 0.06), (-0.1, 0.05), (-0.22, -0.03), (-0.1, -0.06), (-0.01, -0.06)], 0.024, 'iron', T)
        else: b.prism([(-0.02, -0.12), (0.02, -0.12), (0.03, 0.0), (0.055, 0.1), (0.0, 0.4), (-0.055, 0.1), (-0.03, 0.0)], 0.026, 'iron', T)
        b.cyl(0.03, 0.05, x, yy(h - 0.16), h - 0.16, 'gold', n=7)
    for x, h, q in ((-0.8, 2.15, 'axt'), (-0.42, 2.25, 'speer'), (0.42, 2.05, 'speer'), (0.8, 2.2, 'axt')): stange(x, h, q)
    # Schwert hängt zwischen den Stangen, davor ein Rundschild
    T = Matrix.Translation((0.0, -0.27, 1.15)); b.prism([(-0.032, 0.2), (-0.026, -0.66), (0.0, -0.76), (0.026, -0.66), (0.032, 0.2)], 0.016, 'iron', T); b.box(0.26, 0.04, 0.04, 0, -0.27, 1.37, 'gold', bev=0.01); b.stab((0, -0.27, 1.38), (0, -0.27, 1.55), 0.017, 'leder', 6); b.kugel(0.032, 0, -0.27, 1.58, 'gold', n=7, k=4)
    for x, z, m, m2, q in ((-0.6, 0.62, 'decke', 'gold', PI / 2), (0.62, 0.6, 'decke2', 'papier', PI / 4)):
        rot = (PI / 2 + 0.16, 0, 0); b.lathe([(0.37, -0.02), (0.385, 0.0), (0.385, 0.025), (0.355, 0.035)], 18, 'iron', x, -0.52, z, rot, close=False)
        b.lathe([(0.355, 0.03), (0.2, 0.075), (0.1, 0.09)], 18, lambda i, k: m if i < 9 else m2, x, -0.52, z, rot, a0=q, close=False); b.lathe([(0.1, 0.085), (0.085, 0.13), (0.03, 0.155), (0.001, 0.157)], 10, 'iron', x, -0.52, z, rot, close=False)
    b.fertig('waffen')

# ------------------------------------------------ Bücherwand (Rückseite y = 0), Breite 1.6, Höhe 3.2
def buecher(name, seed, mitte):
    b = Bau(); r = random.Random(seed); W, H, D = 1.6, 3.2, 0.42
    for s in (-1, 1): b.box(0.075, D, H - 0.1, s * (W / 2 - 0.0375), -D / 2, (H - 0.1) / 2, 'wood_dark', bev=0.012); b.box(0.1, 0.05, H - 0.55, s * (W / 2 - 0.05), -D - 0.012, H / 2 - 0.02, 'wood2', bev=0.012); b.box(0.13, 0.07, 0.1, s * (W / 2 - 0.05), -D - 0.015, H - 0.34, 'wood', bev=0.015)
    b.box(W, 0.02, H - 0.1, 0, -0.012, H / 2, 'dunkel', bev=0)
    b.box(W + 0.02, D + 0.06, 0.12, 0, -D / 2 - 0.02, 0.06, 'wood_dark', bev=0.02); b.box(W, 0.06, 0.2, 0, -D + 0.0, H - 0.2, 'wood2', bev=0.015)
    b.box(W + 0.02, D + 0.07, 0.06, 0, -D / 2 - 0.03, H - 0.08, 'wood', bev=0.012); b.box(W + 0.05, D + 0.13, 0.05, 0, -D / 2 - 0.06, H - 0.025, 'wood_dark', bev=0.015)
    for s in (-1, 1):  # Schranktüren unten
        x = s * (W / 4 - 0.03); b.box(W / 2 - 0.09, 0.035, 0.6, x, -D + 0.02, 0.46, 'wood', bev=0.008); b.box(W / 2 - 0.27, 0.03, 0.42, x, -D - 0.002, 0.46, 'wood2', bev=0.02); b.ring(0.024, 0.006, s * 0.06, -D - 0.005, 0.47, 'gold', (PI / 2, 0, 0), 8, 4)
    zs = [0.80, 1.22, 1.62, 2.02, 2.40, 2.76]; 
    for z in zs[:-1]: b.box(W - 0.14, D - 0.03, 0.035, 0, -D / 2, z, 'wood', bev=0.006)
    F = ['b1', 'b2', 'b3', 'b4', 'b5', 'b5', 'b6', 'b7', 'b8', 'b1']
    def buch(x, z, t, h, d, m, lean=0.0, zier=True):
        y = -D + 0.05 + d / 2 + r.random() * 0.03; c, sn = math.cos(lean), math.sin(lean); T = Matrix.Translation((x, y, z)) @ Euler((0, lean, 0)).to_matrix().to_4x4(); X = t / 2 - 0.0015; vs = []
        for zz in (0, h): vs += [(-X, -d / 2 + 0.008, zz), (0, -d / 2 - 0.004, zz), (X, -d / 2 + 0.008, zz), (X, d / 2, zz), (-X, d / 2, zz)]
        b.add(vs, [(0, 1, 6, 5), (1, 2, 7, 6), (2, 3, 8, 7), (4, 0, 5, 9), (5, 6, 7, 8, 9)], [m, m, m, m, 'papier2'], T)
        if zier and h > 0.24 and r.random() < 0.55:
            for q in (0.16, 0.8): zq = h * q; b.add([(-X, -d / 2 + 0.005, zq), (0, -d / 2 - 0.007, zq), (X, -d / 2 + 0.005, zq), (X, -d / 2 + 0.005, zq + 0.014), (0, -d / 2 - 0.007, zq + 0.014), (-X, -d / 2 + 0.005, zq + 0.014)], [(0, 1, 4, 5), (1, 2, 3, 4)], 'gold', T)
    for k in range(5):
        z = zs[k] + 0.018; room = zs[k + 1] - zs[k] - 0.05; x = -W / 2 + 0.085; end = W / 2 - 0.085; luecke = r.uniform(-0.45, 0.35) if k != mitte else -0.42; done = False
        while x < end - 0.03:
            if not done and x > luecke:  # Unterbrechung: liegender Stapel, Rollen, Fläschchen oder Lücke mit schrägen Büchern
                done = True; art = (seed + k) % 4 if k != mitte else 9
                if art == 9: w = 0.84
                elif art == 0:
                    w = 0.3; zz = z
                    for i in range(4): hh = r.uniform(0.035, 0.06); b.box(0.24 - 0.02 * i, 0.27, hh - 0.004, x + 0.15 + r.uniform(-0.015, 0.015), -D / 2 - 0.02, zz + hh / 2, r.choice(F), (0, 0, r.uniform(-0.15, 0.15)), 0.005); zz += hh
                elif art == 1:
                    w = 0.36
                    for i, (px, pz) in enumerate(((0.05, 0.03), (0.12, 0.03), (0.19, 0.03), (0.26, 0.03), (0.085, 0.09), (0.155, 0.09), (0.225, 0.09), (0.12, 0.15), (0.19, 0.15))): b.lathe([(0.012, 0.004), (0.03, 0), (0.031, 0.3 + 0.03 * r.random())], 7, 'papier' if i % 3 else 'papier2', x + px + 0.02, -D + 0.05, z + pz, (-PI / 2, 0, 0), close=False)
                elif art == 2:
                    w = 0.3; b.lathe([(0.05, 0), (0.06, 0.03), (0.055, 0.08), (0.02, 0.12), (0.024, 0.15)], 9, 'glas_h', x + 0.08, -D + 0.14, z); b.lathe([(0.03, 0), (0.035, 0.1), (0.015, 0.13), (0.018, 0.16)], 8, 'siegel', x + 0.2, -D + 0.12, z)
                else: w = r.uniform(0.1, 0.16)
                x += w; continue
            t = r.uniform(0.028, 0.068); h = min(room, r.uniform(0.22, 0.345)); 
            if x + t > end: break
            if r.random() < 0.06 and x + t + 0.12 < end: buch(x + 0.03, z, t, h * 0.92, 0.24, r.choice(F), 0.22); x += t + 0.085; continue
            buch(x + t / 2, z, t, h, r.uniform(0.22, 0.29), r.choice(F)); x += t + 0.001
    b.fertig(name)

# ------------------------------------------------ Schreibpult: schräge Platte, Schubladen, Federn, Blätter (Schreiberseite −y)
def pult():
    b = Bau(); W, D = 1.25, 0.72; a = 0.30
    for sx in (-1, 1):
        for sy in (-1, 1): b.lathe([(0.045, 0), (0.05, 0.06), (0.03, 0.1), (0.045, 0.2), (0.028, 0.34), (0.042, 0.5), (0.045, 0.66)], 8, 'wood_dark', sx * (W / 2 - 0.09), sy * (D / 2 - 0.09), 0)
        b.box(0.05, D - 0.2, 0.05, sx * (W / 2 - 0.09), 0, 0.12, 'wood2', bev=0.01)
    b.box(W - 0.2, 0.05, 0.05, 0, 0.1, 0.12, 'wood2', bev=0.01); b.box(W - 0.06, D - 0.06, 0.2, 0, 0, 0.75, 'wood', bev=0.015)
    for s in (-1, 1): b.box(W / 2 - 0.12, 0.03, 0.13, s * (W / 4 - 0.02), -D / 2 + 0.02, 0.75, 'wood2', bev=0.012); b.kugel(0.018, s * (W / 4 - 0.02), -D / 2 - 0.005, 0.75, 'gold', n=6, k=4)
    pts = [(-D / 2 - 0.02, 0.85), (D / 2, 0.85), (D / 2, 1.09), (D / 2 - 0.17, 1.09), (-D / 2 - 0.02, 0.92)]  # Keil: Seitenansicht y/z
    T = Euler((0, 0, PI / 2)).to_matrix().to_4x4(); b.prism(pts, W, 'wood', T)
    b.box(W + 0.03, 0.05, 0.05, 0, -D / 2 - 0.02, 0.925, 'wood_dark', bev=0.012); b.box(W + 0.03, 0.2, 0.03, 0, D / 2 - 0.085, 1.10, 'wood_dark', bev=0.01)
    dz, dy = 1.09 - 0.92, D - 0.17 + 0.02; ang = math.atan2(dz, dy); P = lambda x, t, h=0.0: (x, -D / 2 - 0.02 + t * dy - math.sin(ang) * h, 0.92 + t * dz + math.cos(ang) * h)
    def blatt(x, t, w, l, m, q, h): b.box(w, l, 0.004, *P(x, t, h), m, (ang, 0, q), bev=0)
    blatt(-0.06, 0.5, 0.3, 0.4, 'papier', 0.05, 0.006); blatt(0.0, 0.52, 0.3, 0.4, 'papier2', -0.1, 0.004); blatt(0.42, 0.55, 0.22, 0.32, 'papier', -0.25, 0.005)
    for i in range(7): b.box(0.22 - 0.05 * (i % 3), 0.008, 0.002, *P(-0.075 + 0.008 * i * 0, 0.78 - i * 0.075, 0.0095), 'tinte', (ang, 0, 0.05), bev=0)
    b.cyl(0.018, 0.004, *P(0.03, 0.2, 0.01), 'siegel', (ang, 0, 0), 8)
    # Buch links, Tintenfass, Feder, Kerze auf der Ablage
    b.box(0.24, 0.32, 0.05, *P(-0.44, 0.5, 0.026), 'b1', (ang, 0, 0.12), 0.006)
    b.lathe([(0.035, 0), (0.04, 0.02), (0.036, 0.045), (0.016, 0.055), (0.018, 0.068), (0.012, 0.06)], 8, 'tinte', 0.22, D / 2 - 0.09, 1.115)
    b.stab((0.22, D / 2 - 0.09, 1.14), (0.29, D / 2 - 0.06, 1.36), 0.004, 'feder', 4); b.prism([(-0.006, 0), (0.024, 0.05), (0.03, 0.16), (0.004, 0.24), (-0.024, 0.15), (-0.02, 0.05)], 0.004, 'feder', Matrix.Translation((0.245, D / 2 - 0.08, 1.2)) @ Euler((-0.1, 0.3, 0.3)).to_matrix().to_4x4())
    b.lathe([(0.06, 0), (0.065, 0.012), (0.02, 0.018), (0.02, 0.05), (0.035, 0.055)], 9, 'gold', 0.5, D / 2 - 0.09, 1.115); kerze(b, 0.5, D / 2 - 0.09, 1.165, 0.17)
    for i in range(3): b.lathe([(0.01, 0.003), (0.022, 0), (0.022, 0.3)], 7, 'papier', -0.5 + 0.055 * i, D / 2 - 0.09 + 0.0, 1.137 + 0.0, (0, PI / 2, 0.0) if False else (PI / 2 * 0, PI / 2, 0.1 * i), close=False)
    b.fertig('pult')

# ------------------------------------------------ Globus im Gestell
def globus():
    b = Bau(); zc = 0.98; r = 0.40; n, k = 20, 12; T = Matrix.Translation((0, 0, zc)) @ Euler((0, 0.41, 0)).to_matrix().to_4x4(); vs, fs, ms = [], [], []
    for j in range(k + 1): t = -PI / 2 + PI * j / k; vs += [(math.cos(TAU * i / n) * math.cos(t) * r, math.sin(TAU * i / n) * math.cos(t) * r, math.sin(t) * r) for i in range(n)]
    for j in range(k):
        for i in range(n):
            a, t = TAU * (i + 0.5) / n, -PI / 2 + PI * (j + 0.5) / k; q = math.sin(a * 2 + 1.0 + 1.6 * math.sin(t * 2.3)) + 0.9 * math.sin(t * 3.1 + a + 0.6) + 0.5 * math.sin(a * 5 - t * 4); fs.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i)); ms.append('land' if q > 0.55 and abs(t) < 1.2 else 'papier' if abs(t) > 1.3 else 'meer')
    b.add(vs, fs, ms, T)
    b.ring(r + 0.045, 0.016, 0, 0, zc, 'gold', (PI / 2, 0, 0), 24, 5); b.stab(tuple(T @ Vector((0, 0, -r - 0.05))), tuple(T @ Vector((0, 0, r + 0.05))), 0.012, 'gold', 6)
    b.lathe([(r + 0.07, -0.03), (r + 0.17, -0.03), (r + 0.18, 0.0), (r + 0.17, 0.02), (r + 0.07, 0.02), (r + 0.07, -0.03)], 24, 'wood', 0, 0, zc, close=False); b.lathe([(r + 0.09, 0.022), (r + 0.14, 0.022)], 24, 'papier2', 0, 0, zc, close=False)
    for i in range(4): t = TAU * i / 4 + PI / 4; b.lathe([(0.03, 0), (0.042, 0.05), (0.022, 0.1), (0.036, 0.3), (0.022, 0.42), (0.04, 0.6), (0.026, 0.72), (0.036, 0.95)], 8, 'wood_dark', math.cos(t) * 0.52, math.sin(t) * 0.52, 0)
    for t in (PI / 4, -PI / 4): b.box(1.0, 0.05, 0.05, 0, 0, 0.17, 'wood2', (0, 0, t), 0.012)
    b.lathe([(0.1, 0.14), (0.12, 0.2), (0.04, 0.26), (0.035, 0.42), (0.05, 0.52)], 10, 'wood_dark')
    b.fertig('globus')

# ------------------------------------------------ Radleuchter, Ursprung = Radmitte, Aufhängung bei z = 1.15
def leuchter():
    b = Bau(); n = 18; Rr = 0.78
    b.lathe([(Rr - 0.06, -0.05), (Rr + 0.05, -0.05), (Rr + 0.06, 0), (Rr + 0.05, 0.05), (Rr - 0.06, 0.05), (Rr - 0.06, -0.05)], n, lambda i, k: 'wood2' if (i // 3) % 2 else 'wood', close=False); b.lathe([(Rr + 0.056, -0.03), (Rr + 0.07, -0.02), (Rr + 0.07, 0.02), (Rr + 0.056, 0.03)], n, 'iron', close=False)
    for a in (0, PI / 2): b.box(2 * Rr - 0.06, 0.07, 0.06, 0, 0, 0, 'wood_dark', (0, 0, a), 0.012)
    b.lathe([(0.03, -0.16), (0.09, -0.08), (0.11, 0.0), (0.09, 0.07), (0.04, 0.1)], 9, 'iron')
    for i in range(8):
        t = TAU * i / 8 + PI / 8; x, y = math.cos(t) * Rr, math.sin(t) * Rr; b.lathe([(0.02, 0.05), (0.022, 0.09), (0.062, 0.115), (0.066, 0.13), (0.02, 0.125)], 8, 'iron', x, y, 0); kerze(b, x, y, 0.125, 0.12 + 0.05 * ((i * 5) % 3) / 2, 0.024)
        if i % 2 == 0:
            A, B = Vector((x, y, 0.04)), Vector((x * 0.05, y * 0.05, 1.02)); m = 7
            for q in range(m): p0, p1 = A.lerp(B, q / m), A.lerp(B, (q + 0.92) / m); b.stab(p0, p1, 0.009 if q % 2 else 0.013, 'iron', 4)
    b.ring(0.05, 0.012, 0, 0, 1.06, 'iron', (PI / 2, 0, 0), 10, 5); b.stab((0, 0, 1.1), (0, 0, 1.5), 0.012, 'iron', 5)
    b.fertig('leuchter')

# ------------------------------------------------ Emils Lager: Pritsche, Decke, Posttasche, aufgerissene Briefe, Stiefel (Kopfende −x, Wandseite y = 0)
def lager():
    b = Bau(); L, D = 2.05, 0.9
    for x in (-L / 2 + 0.05, L / 2 - 0.05):
        for y in (-0.06, -D + 0.06): b.box(0.1, 0.1, 0.52 if x > 0 else 0.85, x, y, 0.26 if x > 0 else 0.425, 'wood_dark', bev=0.02)
    b.box(0.06, D - 0.1, 0.34, -L / 2 + 0.05, -D / 2, 0.62, 'wood2', bev=0.015); b.box(L - 0.1, 0.06, 0.16, 0, -D + 0.05, 0.36, 'wood', bev=0.015); b.box(L - 0.1, 0.06, 0.16, 0, -0.05, 0.36, 'wood', bev=0.015); b.box(0.06, D - 0.1, 0.16, L / 2 - 0.05, -D / 2, 0.36, 'wood2', bev=0.015)
    def polster(x0, x1, y0, y1, z0, h, m, nx, ny, wel, seed):  # weiche Fläche als Raster mit herunterhängendem Rand
        r = random.Random(seed); vs, fs = [], []
        for j in range(ny + 1):
            for i in range(nx + 1):
                u, v = i / nx, j / ny; e = min(1, 5 * min(u, 1 - u, v, 1 - v)); vs.append((x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, z0 + h * e ** 0.5 + (r.random() - 0.5) * wel * e))
        for j in range(ny):
            for i in range(nx): a = j * (nx + 1) + i; fs += [(a, a + 1, a + nx + 2), (a, a + nx + 2, a + nx + 1)]
        b.add(vs, fs, m)
    polster(-L / 2 + 0.09, L / 2 - 0.09, -D + 0.09, -0.08, 0.38, 0.13, 'stroh', 9, 5, 0.03, 3); polster(-0.35, L / 2 - 0.03, -D - 0.02, -0.06, 0.40, 0.16, 'decke', 9, 6, 0.05, 5); polster(-0.42, -0.2, -D + 0.02, -0.08, 0.45, 0.14, 'leinen', 3, 6, 0.03, 8)
    b.add([(x, y, z) for x, z in ((-0.3, 0.44), (0.2, 0.44), (0.7, 0.44), (L / 2 - 0.05, 0.44), (-0.26, 0.24), (0.2, 0.17), (0.7, 0.26), (L / 2 - 0.07, 0.21)) for y in (-D - 0.005 - 0.02 * (z < 0.4),)], [(4, 5, 1, 0), (5, 6, 2, 1), (6, 7, 3, 2)], 'decke')
    polster(-L / 2 + 0.12, -0.5, -D + 0.14, -0.14, 0.47, 0.13, 'leinen', 5, 5, 0.03, 9)
    # Posttasche am Bettpfosten
    T = Matrix.Translation((-L / 2 + 0.12, -D - 0.1, 0.42)); b.kugel(0.2, -L / 2 + 0.14, -D - 0.1, 0.36, 'leder', 1.0, 0.42, 0.95, 9, 6, jit=0.05); b.prism([(-0.19, 0.12), (-0.17, -0.02), (0, -0.09), (0.17, -0.02), (0.19, 0.12), (0, 0.17)], 0.03, 'leder_d', Matrix.Translation((-L / 2 + 0.14, -D - 0.185, 0.41))); b.kugel(0.022, -L / 2 + 0.14, -D - 0.205, 0.35, 'gold', n=6, k=4)
    b.stab((-L / 2 - 0.02, -D - 0.09, 0.45), (-L / 2 + 0.05, -D + 0.04, 0.88), 0.012, 'leder_d', 4); b.stab((-L / 2 + 0.3, -D - 0.09, 0.45), (-L / 2 + 0.05, -D + 0.04, 0.88), 0.012, 'leder_d', 4)
    r = random.Random(4)
    for i in range(20):  # Briefe, vor dem Bett verstreut und auf der Decke
        if i < 13: x, y, z = r.uniform(-0.75, 0.75), -D - r.uniform(0.15, 0.62), 0.006 + 0.004 * i
        else: x, y, z = 0.25 + r.uniform(-0.25, 0.3), -0.45 + r.uniform(-0.2, 0.2), 0.585 + 0.004 * (i - 13)
        q = r.uniform(-1.5, 1.5); b.box(0.2, 0.13, 0.003, x, y, z, 'papier' if i % 3 else 'papier2', (0, 0, q), bev=0)
        if i % 2: b.add([(-0.1, 0.065, 0.002), (0.1, 0.065, 0.002), (0.0, 0.12, 0.045)], [(0, 1, 2), (2, 1, 0)], 'papier2', Matrix.Translation((x, y, z)) @ Euler((0, 0, q)).to_matrix().to_4x4())
        else: b.cyl(0.018, 0.006, x + 0.01, y, z + 0.003, 'siegel', n=6)
    for s in (0, 1):  # Stiefel
        x, y = 0.98 + 0.16 * s, -D - 0.22 - 0.05 * s; b.lathe([(0.062, 0.05), (0.055, 0.12), (0.066, 0.26), (0.074, 0.3), (0.06, 0.29)], 8, 'leder_d', x, y, 0); b.kugel(0.06, x, y - 0.09, 0.045, 'leder_d', 0.95, 1.9, 0.8, 8, 4)
    b.fertig('lager')

# ------------------------------------------------ Säcke und Apfelkorb
def saecke():
    b = Bau()
    def sack(x, y, z, s, m, rot, seed, lieg=False):
        T0 = b.M.copy(); b.M = Matrix.Translation((x, y, z)) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Scale(s, 4); r = random.Random(seed); n = 11; pr = [(0.13, 0.0), (0.26, 0.03), (0.31, 0.16), (0.30, 0.34), (0.24, 0.50), (0.12, 0.60), (0.07, 0.63), (0.10, 0.69), (0.13, 0.75)]; vs = []
        for k, (q, h) in enumerate(pr):
            for i in range(n): a = TAU * i / n; f = 1 + (r.random() - 0.5) * 0.12 + (0.12 * (i % 2) if 4 < k else 0); vs.append((math.cos(a) * q * f, math.sin(a) * q * f * 0.86, h + (r.random() - 0.5) * 0.025 * (k > 0)))
        fs = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(pr) - 1) for i in range(n)] + [tuple((len(pr) - 1) * n + i for i in range(n))]; b.add(vs, fs, m); b.ring(0.078, 0.014, 0, 0, 0.63, 'leder_d', (0, 0, 0), 9, 4); b.M = T0
    sack(-0.55, 0, 0, 1.15, 'sack', (0, 0, 0.3), 1); sack(0.12, 0.1, 0, 1.05, 'sack2', (0, 0.05, 1.3), 2); sack(-0.2, -0.38, 0, 0.92, 'sack', (0.03, -0.08, 2.3), 3); sack(-0.62, -0.42, 0.2, 0.85, 'sack2', (PI / 2 - 0.15, 0, -0.5), 4)
    x, y = 0.72, -0.18  # Korb
    b.lathe([(0.2, 0), (0.27, 0.12), (0.30, 0.26), (0.32, 0.27), (0.27, 0.262), (0.24, 0.17)], 14, lambda i, k: 'stroh' if (i + k) % 2 else 'wood', x, y, 0); b.lathe([(0.262, 0.2), (0.001, 0.22)], 12, 'dunkel', x, y, 0, close=False)
    for i in range(11): a = i * 2.4; q = 0.055 * math.sqrt(i) + 0.01; b.kugel(0.062, x + math.cos(a) * q, y + math.sin(a) * q, 0.27 + 0.05 * (1 - q / 0.2), 'apfel' if i % 3 else 'apfel2', n=7, k=4, seed=i, jit=0.08)
    for i in range(3): b.kugel(0.06, 0.45 + 0.19 * i, -0.62 - 0.07 * (i % 2), 0.055, 'apfel', n=7, k=4, jit=0.08, seed=i)
    b.fertig('saecke')

NUR = sys.argv[sys.argv.index('--') + 2:] if '--' in sys.argv else []
for n, f in dict(fass=fass, presse=presse, flaschen=flaschen, kamin=kamin, waffen=waffen, buch_a=lambda: buecher('buch_a', 5, 9), buch_b=lambda: buecher('buch_b', 8, 1), pult=pult, globus=globus, leuchter=leuchter, lager=lager, saecke=saecke).items():
    if not NUR or n in NUR: f()
