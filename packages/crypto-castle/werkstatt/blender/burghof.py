"""Modelle für Burghof, Brunnenhof und Brunnenstube.

Aufruf (im Ordner crypto-castle), ohne Namen entstehen alle:
  /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python blender/burghof.py -- [namen …]

Erzeugt assets/blender/burghof_*.glb. Alle Maße stehen gleich in Spielkoordinaten (x, y = oben, z = zum Betrachter),
umgerechnet wird erst beim Anlegen der Netze. Bekannte Materialnamen (wood, stone, iron …) bekommen im Spiel Maserung,
alle anderen werden als Stoff in ihrer eigenen Farbe gezeichnet.
"""
import bpy, bmesh, math, os, random, sys
from mathutils import Matrix, Vector, Euler

OUT = os.environ.get('BH_OUT') or os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'blender')
PI, TAU = math.pi, math.tau
sin, cos = math.sin, math.cos
COL = dict(wood=0xb8683a, wood2=0xa45a31, wood_dark=0x7a4426, iron=0x4a4d55, gold=0xe0a93a, stone=0x9a9da3, stone2=0x84878e, stone_dark=0x5d6066,
           rune=0x58c4ea, wax=0xe6dabd, coal=0x1c1512, earth=0x3d3022, hay=0xa88f4e, keyhole=0x0c0c0c,
           tuch_rot=0x8a2b22, tuch_creme=0xb9a988, tuch_blau=0x2c4668, tuch_ocker=0x9a7433, leinen=0x8f8062, leinen2=0x776a50, seil=0x7d6843,
           ton=0x8e5233, ton2=0x6f4a35, brot=0x9c6a35, apfel=0x8f2f22, kohl=0x55703a, moos=0x3b4f26, moos2=0x54682f, blatt=0x2c5030, blatt2=0x3f6b36, blatt3=0x5c7f42, stiel=0x33281d,
           farn=0x2f5f3b, farn2=0x47804a, pilzstiel=0xa9bdb9, pilz=0x3c7486, rinde=0x4a4034, rinde2=0x2f2a22, rinde3=0x5f5545, papier=0xcdb98a, papier2=0xb9a473, siegel=0x8c1f1c, tinte=0x14182a,
           mantel=0x27364a, leder=0x4c3322, kupfer=0x9a5a34, schatten=0x070a0d)

def lin(h):
    c = [(h >> 16) & 255, (h >> 8) & 255, h & 255]
    return tuple(((v / 255) / 12.92) if v / 255 <= 0.04045 else (((v / 255 + 0.055) / 1.055) ** 2.4) for v in c)

class M:
    """Sammelt Teile je Material: v = Punkte, f = Flächen."""
    def __init__(s, name, seed=1): s.name = name; s.d = {}; s.r = random.Random(seed); s.T = Matrix(); s.st = []
    def push(s, x=0, y=0, z=0, rx=0, ry=0, rz=0, k=1): s.st.append(s.T.copy()); s.T = s.T @ Matrix.Translation((x, y, z)) @ Euler((rx, ry, rz), 'ZXY').to_matrix().to_4x4() @ Matrix.Scale(k, 4)
    def pop(s): s.T = s.st.pop()
    def add(s, mat, vs, fs):
        V, F = s.d.setdefault(mat, ([], [])); b = len(V); V.extend([s.T @ Vector(v) for v in vs]); F.extend([[b + i for i in f] for f in fs])
    # Quader mit Fase; tx, tz: Verjüngung oben; jit: leichte Unregelmäßigkeit
    def box(s, mat, w, h, d, x=0, y=0, z=0, rx=0, ry=0, rz=0, bev=0.02, tx=1, tz=1, jit=0.0, m=None):
        R = m if m is not None else Matrix.Translation((x, y, z)) @ Euler((rx, ry, rz), 'ZXY').to_matrix().to_4x4()
        P = [Vector((a * w / 2 * (tx if b > 0 else 1) + s.r.uniform(-jit, jit), b * h / 2 + s.r.uniform(-jit, jit), c * d / 2 * (tz if b > 0 else 1) + s.r.uniform(-jit, jit))) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]
        Q = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
        if bev <= 0: s.add(mat, [R @ p for p in P], Q); return
        bm = bmesh.new(); vs = [bm.verts.new(p) for p in P]; [bm.faces.new([vs[i] for i in q]) for q in Q]
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(bev, w / 3.2, h / 3.2, d / 3.2), segments=1, affect='EDGES', profile=0.5)
        bm.verts.index_update(); s.add(mat, [R @ v.co for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces]); bm.free()
    def beam(s, mat, a, b, w, h=None, bev=0.015, tx=1, roll=0, jit=0.0): # Balken von a nach b
        a, b = Vector(a), Vector(b); d = b - a; L = d.length; q = d.to_track_quat('Y', 'Z').to_matrix().to_4x4()
        s.box(mat, w, L, h or w, bev=bev, tx=tx, tz=tx, jit=jit, m=Matrix.Translation((a + b) / 2) @ q @ Matrix.Rotation(roll, 4, 'Y'))
    def tube(s, mat, pts, rad, n=6, cap=True, fl=None):
        pts = [Vector(p) for p in pts]; rad = rad if isinstance(rad, (list, tuple)) else [rad] * len(pts); V, F = [], []; u = None
        for i, p in enumerate(pts):
            d = ((pts[min(i + 1, len(pts) - 1)]) - pts[max(i - 1, 0)]).normalized(); u = (u - d * u.dot(d)).normalized() if u else d.orthogonal().normalized(); v = d.cross(u)
            for k in range(n): t = k / n * TAU; r = rad[i] * (fl(i, k) if fl else 1); V.append(p + u * cos(t) * r + v * sin(t) * r)
        for i in range(len(pts) - 1):
            for k in range(n): a, b = i * n + k, i * n + (k + 1) % n; F.append((a, b, b + n, a + n))
        if cap: F.append(tuple(reversed(range(n)))); F.append(tuple(range(len(V) - n, len(V))))
        s.add(mat, V, F)
    def lathe(s, mat, prof, n=10, x=0, y=0, z=0, rx=0, ry=0, rz=0, a0=0, sw=TAU, jit=0): # Profil [(r, y)] von unten nach oben
        R = Matrix.Translation((x, y, z)) @ Euler((rx, ry, rz), 'ZXY').to_matrix().to_4x4(); full = abs(sw - TAU) < 1e-6; m = n if full else n + 1; V, F = [], []
        for r, yy in prof:
            for k in range(m): t = a0 + k / n * sw; q = r * (1 + s.r.uniform(-jit, jit)); V.append(R @ Vector((sin(t) * q, yy, cos(t) * q)))
        for i in range(len(prof) - 1):
            for k in range(n): a, b = i * m + k, i * m + (k + 1) % m; F.append((a, b, b + m, a + m))
        s.add(mat, V, F)
    def blob(s, mat, c, r, sub=1, jit=0.12, rx=0, ry=0, rz=0, flat=None): # Kugel, Sack, Moospolster; flat = Unterseite abschneiden
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); r = (r, r, r) if not isinstance(r, tuple) else r; R = Matrix.Translation(c) @ Euler((rx, ry, rz), 'ZXY').to_matrix().to_4x4(); V = []
        for v in bm.verts:
            p = v.co * (1 + s.r.uniform(-jit, jit)); p = Vector((p.x * r[0], p.y * r[1], p.z * r[2]))
            if flat is not None: p.y = max(p.y, flat * r[1])
            V.append(R @ p)
        s.add(mat, V, [[v.index for v in f.verts] for f in bm.faces]); bm.free()
    def cloth(s, fn, nu, nv, mat, th=0.015, back=True): # Tuch: fn(u, v) → Punkt, mat(i, j) → Material; Vorder- und Rückseite
        P = [[Vector(fn(i / nu, j / nv)) for j in range(nv + 1)] for i in range(nu + 1)]
        for i in range(nu):
            for j in range(nv):
                m = mat(i, j) if callable(mat) else mat; q = [P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]]; n = (q[1] - q[0]).cross(q[3] - q[0]).normalized() * th
                s.add(m, q, [(0, 1, 2, 3)]);
                if back: s.add(m, [p - n for p in q], [(3, 2, 1, 0)])
    def tri2(s, mat, a, b, c): s.add(mat, [a, b, c], [(0, 1, 2), (2, 1, 0)])
    def out(s):
        for o in list(bpy.data.objects): bpy.data.objects.remove(o)
        for b in list(bpy.data.meshes): bpy.data.meshes.remove(b)
        tris = 0
        for name, (V, F) in s.d.items():
            me = bpy.data.meshes.new(name); me.from_pydata([(v.x, -v.z, v.y) for v in V], [], F); me.update(); tris += sum(len(f) - 2 for f in F)
            mt = bpy.data.materials.get(name)
            if not mt: mt = bpy.data.materials.new(name); mt.use_nodes = True; b = mt.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*lin(COL[name]), 1); b.inputs['Roughness'].default_value = 0.85
            me.materials.append(mt); o = bpy.data.objects.new(s.name + '_' + name, me); bpy.context.scene.collection.objects.link(o)
        bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'burghof_' + s.name + '.glb'), export_format='GLB', export_apply=True, export_yup=True, export_normals=False, export_texcoords=False)
        print('MODELL', s.name, 'Dreiecke', tris)

# ------------------------------------------------------------------ Bausteine
def fass(m, x, y, z, r=0.36, h=0.9, rx=0, ry=0, rz=0, mat='wood2', n=10):
    m.push(x, y, z, rx, ry, rz); m.lathe(mat, [(r * 0.8, 0), (r * 0.95, h * 0.2), (r, h * 0.5), (r * 0.95, h * 0.8), (r * 0.8, h)], n); m.lathe('wood_dark', [(r * 0.78, h - 0.03), (0.001, h - 0.03)], n); m.lathe('wood_dark', [(0.001, 0.03), (r * 0.78, 0.03)], n)
    for t in (0.14, 0.34, 0.66, 0.86): q = r * (1 - 0.2 * (2 * t - 1) ** 2) + 0.008; m.lathe('iron', [(q + 0.007, h * t - 0.026), (q + 0.007, h * t + 0.026)], n)
    m.pop()
def sack(m, x, y, z, s=1, ry=0, rz=0, mat='leinen', offen=False):
    m.push(x, y, z, 0, ry, rz, s); w = 0.27; m.lathe(mat, [(w * 0.75, 0), (w * 1.08, 0.08), (w * 1.12, 0.24), (w * 0.9, 0.42), (w * 0.42, 0.55)] + ([(w * 0.62, 0.62), (w * 0.7, 0.6)] if offen else [(w * 0.2, 0.585), (w * 0.42, 0.68), (w * 0.3, 0.7), (0.001, 0.69)]), 9, jit=0.06)
    m.lathe('seil', [(w * 0.3, 0.555), (w * 0.34, 0.575), (w * 0.3, 0.595)], 7); m.pop()
def rad(m, R=0.52, x=0, y=0, z=0, rx=0, ry=0, rz=0, sp=8, fehlt=()): # Wagenrad, Achse entlang z
    m.push(x, y, z, rx, ry, rz); n = 16
    for i in range(n):
        if i in fehlt: continue
        a = (i + 0.5) / n * TAU; m.box('wood2', TAU * R / n * 1.04, 0.085, 0.075, cos(a) * (R - 0.05), sin(a) * (R - 0.05), 0, rz=a + PI / 2, bev=0)
        m.box('iron', TAU * R / n * 1.09, 0.016, 0.08, cos(a) * R, sin(a) * R, 0, rz=a + PI / 2, bev=0)
    for i in range(sp):
        a = i / sp * TAU; L = R - 0.08 if int((i + 0.0) / sp * n) not in fehlt else R * 0.5; m.beam('wood', (cos(a) * 0.05, sin(a) * 0.05, 0), (cos(a) * L, sin(a) * L, 0), 0.05, 0.045, bev=0)
    m.lathe('wood_dark', [(0.06, -0.11), (0.1, -0.09), (0.12, 0), (0.1, 0.09), (0.06, 0.11), (0.001, 0.115)], 8, rx=PI / 2); m.pop()
def krug(m, x, y, z, s=1, mat='ton', bauch=1): m.lathe(mat, [(0.06, 0), (0.1 * bauch, 0.07), (0.11 * bauch, 0.14), (0.07, 0.24), (0.045, 0.28), (0.062, 0.32), (0.05, 0.32), (0.035, 0.27), (0.001, 0.25)], 9, x, y, z) if s == 1 else (m.push(x, y, z, k=s), krug(m, 0, 0, 0, 1, mat, bauch), m.pop())
def korb(m, x, y, z, inhalt='apfel', s=1):
    m.push(x, y, z, k=s); m.lathe('hay', [(0.16, 0), (0.2, 0.06), (0.21, 0.07), (0.23, 0.16), (0.25, 0.17), (0.25, 0.2), (0.22, 0.2), (0.2, 0.14)], 11); m.lathe(inhalt, [(0.215, 0.15), (0.001, 0.19)], 11)
    for i in range(9): a = i * 2.4; q = 0.055 * i ** 0.5; m.blob(inhalt, (cos(a) * q, 0.2 - q * 0.12, sin(a) * q), 0.056, 1, 0.08)
    m.pop()
def rolle(m, x, y, z, L=0.3, r=0.03, ry=0, rz=PI / 2, siegel=True): # Pergamentrolle; ohne Siegel = im Fach, nur das vordere Ende ist zu sehen
    m.push(x, y, z, 0, ry, rz)
    if not siegel: m.lathe('papier', [(r, -L / 2), (r, L / 2 - 0.002), (r * 0.7, L / 2)], 6); m.lathe('papier', [(r, -L / 2 + 0.002), (r * 0.7, -L / 2)][::-1], 6); m.lathe('schatten', [(r * 0.7, L / 2 - 0.004), (0.001, L / 2 - 0.006)], 6); m.lathe('schatten', [(0.001, -L / 2 + 0.006), (r * 0.7, -L / 2 + 0.004)], 6); m.pop(); return
    m.lathe('papier', [(r * 0.7, -L / 2), (r, -L / 2 + 0.002), (r, L / 2 - 0.002), (r * 0.7, L / 2)], 7); m.lathe('schatten', [(r * 0.7, L / 2 - 0.004), (0.001, L / 2 - 0.006)], 7); m.lathe('schatten', [(0.001, -L / 2 + 0.006), (r * 0.7, -L / 2 + 0.004)], 7)
    if siegel: m.lathe('siegel', [(r + 0.003, -0.022), (r + 0.004, 0.022)], 7); m.blob('siegel', (r + 0.004, 0, 0), (0.008, 0.024, 0.024), 1, 0.1)
    m.pop()
def quaderring(m, r0, r1, y0, h, n, off=0, mats=('stone', 'stone2', 'stone_dark'), bev=0.045, skip=lambda a: False, jit=0.012, fuge=0.018, merk=None):
    for i in range(n):
        a = (i + off) / n * TAU
        if skip(a): continue
        if merk is not None: merk[round((i + off) * 2)] = y0 + h - fuge / 2 # Oberkante merken
        w = TAU * (r0 + r1) / 2 / n; R = Matrix.Rotation(a, 4, 'Y') @ Matrix.Translation((0, y0 + h / 2, (r0 + r1) / 2)); t = PI / n; P = []
        for q, yy in ((r0, 0), (r1, 0), (r1, 1), (r0, 1)): # Keilstein: außen breiter als innen
            for sd in (-1, 1): x = sd * (q * math.tan(t) - fuge / 2); P.append(Vector((x + m.r.uniform(-jit, jit), (yy - 0.5) * (h - fuge), q - (r0 + r1) / 2 + m.r.uniform(-jit, jit))))
        bm = bmesh.new(); vs = [bm.verts.new(p) for p in P]; [bm.faces.new([vs[i] for i in q]) for q in ((0, 1, 3, 2), (2, 3, 5, 4), (4, 5, 7, 6), (6, 7, 1, 0), (0, 2, 4, 6), (1, 7, 5, 3))]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bev, segments=1, affect='EDGES', profile=0.5); bm.verts.index_update(); m.add(m.r.choice(mats), [R @ v.co for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces]); bm.free()

# ------------------------------------------------------------------ Blide (Wurfarm entlang x, Schuss ist gefallen, der Arm ragt auf)
def blide():
    m = M('blide', 3); W, W2, D, I = 'wood', 'wood2', 'wood_dark', 'iron'
    for s in (-1, 1):
        m.box(D, 6.0, 0.34, 0.34, 0, 0.2, s * 1.1, bev=0.04); z0, z1 = s * 1.1, s * 0.72; top = (0, 4.35, z1)
        for x in (-2.35, 2.35): m.beam(W2, (x, 0.36, z0), (x * 0.05, 4.45, z1), 0.27, 0.25, bev=0.03, tx=0.86)
        m.beam(W, (0, 0.36, z0), (0, 4.2, z1), 0.22, 0.22, bev=0.025)
        for y in (1.35, 2.75): k = (y - 0.36) / 4.0; m.beam(D, (-2.35 * (1 - k) - 0.25, y, z0 + (z1 - z0) * k + s * 0.13), (2.35 * (1 - k) + 0.25, y, z0 + (z1 - z0) * k + s * 0.13), 0.16, 0.13, bev=0.02)
        for x in (-1, 1): m.beam(W, (x * 1.55, 0.36, z0 + s * 0.02), (x * 0.05, 1.45, z0 + (z1 - z0) * 0.27), 0.14, 0.12, bev=0.015)
        m.box(D, 0.62, 0.46, 0.3, 0, 4.42, z1, bev=0.05); m.box(I, 0.66, 0.07, 0.33, 0, 4.5, z1, bev=0.01); m.box(I, 0.66, 0.07, 0.33, 0, 4.28, z1, bev=0.01)
        for x in (-2.35, 2.35): m.box(I, 0.4, 0.08, 0.4, x, 0.38, z0, bev=0.012)
        m.beam(W, (-1.25 * 1.0, 0.3, s * 2.0), (-0.1, 2.9, s * 0.86), 0.15, 0.15, bev=0.02); m.box(D, 0.5, 0.2, 0.34, -1.25, 0.12, s * 2.02, bev=0.03) # seitliche Stützen
    for x in (-2.8, -1.25, 1.25, 2.8): m.box(D, 0.26, 0.24, 2.75, x, 0.14, 0, bev=0.03)
    m.lathe(I, [(0.1, -1.02), (0.1, 1.02)], 10, 0, 4.42, 0, rx=PI / 2); [m.lathe(I, [(0.001, 0), (0.17, 0.0), (0.17, 0.05), (0.001, 0.09)], 10, 0, 4.42, s * 0.98, rx=s * PI / 2) for s in (-1, 1)]
    a = math.radians(64); d = Vector((cos(a), sin(a), 0)); c = Vector((0, 4.42, 0)); A, B = c - d * 1.75, c + d * 6.1 # Wurfarm
    m.beam(W2, A, c + d * 2.0, 0.40, 0.34, bev=0.04); m.beam(W, c + d * 1.6, B, 0.27, 0.23, bev=0.03, tx=0.5)
    for t in (-1.5, -0.5, 0.55, 1.62, 1.95): m.beam(I, c + d * (t - 0.05), c + d * (t + 0.05), 0.44, 0.38, bev=0.012)
    for t in (3.0, 4.2, 5.4): m.beam('seil', c + d * (t - 0.09), c + d * (t + 0.09), 0.27 - t * 0.012, 0.23 - t * 0.01, bev=0.02)
    m.beam(I, B - d * 0.1, B + d * 0.28 + Vector((0.06, 0, 0)), 0.05, 0.05, bev=0) # Haken, Schleuder hängt herab
    for s in (-1, 1): m.tube('seil', [B + d * 0.12, B + Vector((0.1, -0.9, s * 0.1)), B + Vector((0.02, -2.0, s * 0.16)), B + Vector((0.05, -2.75, s * 0.05))], 0.022, 5)
    m.blob('leder', B + Vector((0.05, -2.86, 0)), (0.14, 0.2, 0.2), 1, 0.1)
    # Gegengewicht: Bretterkasten voller Steine
    g = A + Vector((0, -0.12, 0)); m.lathe(I, [(0.07, -0.55), (0.07, 0.55)], 8, *A, rx=PI / 2)
    m.push(g.x, g.y, 0, 0, 0, 0.05)
    for s in (-1, 1):
        for x in (-0.34, 0.34): m.beam(I, (x * 0.3, 0.1, s * 0.5), (x, -0.62, s * 0.52), 0.07, 0.035, bev=0)
        for k in range(4): m.box((W, W2)[k % 2], 1.36, 0.24, 0.07, 0, -0.72 - k * 0.25, s * 0.52, bev=0.015); m.box((W2, W)[k % 2], 0.07, 0.24, 0.98, s * 0.62, -0.72 - k * 0.25, 0, bev=0.015)
        for x in (-0.5, 0.5): m.box(D, 0.12, 1.08, 0.06, x, -1.1, s * 0.58, bev=0.012)
    m.box(D, 1.3, 0.08, 1.02, 0, -1.63, 0, bev=0.015)
    for i in range(9): m.blob(('stone2', 'stone_dark', 'stone')[i % 3], ((i % 3 - 1) * 0.36, -0.62 + 0.07 * (i % 2), (i // 3 - 1) * 0.28), 0.24, 1, 0.16)
    m.pop()
    # Haspel am hinteren Ende, Seil zum Arm
    m.lathe(W2, [(0.14, -0.86), (0.14, 0.86)], 9, 2.3, 0.86, 0, rx=PI / 2)
    m.lathe('seil', [(0.17, -0.34), (0.19, -0.2), (0.19, 0.24), (0.17, 0.36)], 9, 2.3, 0.86, 0, rx=PI / 2)
    for s in (-1, 1):
        m.box(D, 0.24, 0.72, 0.16, 2.3, 0.7, s * 0.92, bev=0.02)
        for k in range(3): t = k / 3 * PI + 0.3; m.beam(W, (2.3 - cos(t) * 0.62, 0.86 - sin(t) * 0.62, s * 0.72), (2.3 + cos(t) * 0.62, 0.86 + sin(t) * 0.62, s * 0.72), 0.055, 0.055, bev=0)
    m.box(D, 3.6, 0.07, 0.62, 0.4, 0.29, 0, bev=0.01); [m.box(W, 3.6, 0.2, 0.07, 0.4, 0.4, s * 0.3, bev=0.012) for s in (-1, 1)] # Laufrinne
    m.out()

# ------------------------------------------------------------------ Marktstände (Theke zeigt nach +z, Breite 3,2)
def gestell(m, A, B, W=3.2, D=1.9, seed=1):
    r = m.r
    for x in (-1, 1):
        m.beam('wood_dark', (x * W / 2, 0, D / 2), (x * (W / 2 - 0.03), 2.32, D / 2 + 0.02), 0.11, bev=0.015); m.beam('wood_dark', (x * W / 2, 0, -D / 2), (x * (W / 2 + 0.02), 2.86, -D / 2), 0.11, bev=0.015)
        m.beam('wood', (x * W / 2, 2.3, D / 2 + 0.12), (x * W / 2, 2.88, -D / 2 - 0.08), 0.08, bev=0.01); m.beam('wood', (x * W / 2, 1.85, D / 2), (x * (W / 2 - 0.5), 2.3, D / 2), 0.06, bev=0); m.beam('wood', (x * W / 2, 0.45, -D / 2), (x * W / 2, 0.45, D / 2), 0.07, bev=0)
    m.beam('wood', (-W / 2 - 0.12, 2.33, D / 2), (W / 2 + 0.12, 2.3, D / 2), 0.09, bev=0.01); m.beam('wood', (-W / 2 - 0.12, 2.86, -D / 2), (W / 2 + 0.12, 2.9, -D / 2), 0.09, bev=0.01)
    n = 12 # Tuch: hängt zwischen den Stangen durch, vorn gezackter Behang
    def dach(u, v):
        x = (u - 0.5) * (W + 0.5); z = -D / 2 - 0.12 + v * (D + 0.42); y = 2.94 - 0.56 * v - 0.13 * sin(PI * v) * (0.7 + 0.3 * cos(u * TAU * 2)) - 0.05 * sin(u * PI) ; return (x, y, z)
    m.cloth(lambda u, v: dach(u, 1 - v), n, 5, lambda i, j: (A, B)[i % 2], th=0.02)
    for i in range(n):
        u0, u1 = i / n, (i + 1) / n; a, b = Vector(dach(u0, 1)), Vector(dach(u1, 1)); c = (a + b) / 2; h = 0.24 + 0.02 * (i % 3); mt = (A, B)[i % 2]; o = Vector((0, 0, 0.03))
        for f in (0, 1): q = [a, a + Vector((0.01, -h * 0.72, 0)) + o, c + Vector((0, -h, 0)) + o * 1.3, b + Vector((-0.01, -h * 0.72, 0)) + o, b]; m.add(mt, [p - o * 0.4 * f for p in q], [(0, 1, 2, 3, 4) if not f else (4, 3, 2, 1, 0)])
    for k in range(3): m.box(('wood', 'wood2')[k % 2], W + 0.06, 0.05, 0.235, 0, 0.92, D / 2 - 0.34 + k * 0.24, bev=0.012) # Theke
    for k in range(9): w = W / 9; m.box(('wood2', 'wood')[(k * 5) % 3 % 2], w - 0.012, 0.8 - 0.05 * r.random(), 0.035, -W / 2 + w * (k + 0.5), 0.47, D / 2 + 0.02, rz=r.uniform(-0.012, 0.012), bev=0.008)
    for y in (0.2, 0.74): m.box('wood_dark', W, 0.07, 0.04, 0, y, D / 2 + 0.05, bev=0)
def stand():
    m = M('stand', 5); gestell(m, 'tuch_rot', 'tuch_creme'); y = 0.945
    korb(m, -1.2, y, 0.86); korb(m, -0.68, y, 0.72, 'kohl', 1.05); [krug(m, 0.0 + 0.24 * i, y, 0.62 + 0.09 * (i % 2), (1, 1.15, 0.85)[i], ('ton', 'ton2')[i % 2], 1 + 0.12 * i) for i in range(3)]
    for i in range(5): m.blob('brot', (0.86 + 0.16 * (i % 3) + 0.08 * (i // 3), y + 0.05 + 0.09 * (i // 3), 0.8 - 0.04 * i), (0.11, 0.065, 0.075), 1, 0.05, ry=i * 0.7)
    m.lathe('hay', [(0.16, 0), (0.17, 0.02), (0.17, 0.1), (0.15, 0.12), (0.001, 0.12)], 12, 1.32, y, 0.6); m.box('wood_dark', 0.3, 0.02, 0.05, 1.36, y + 0.13, 0.62, ry=0.5, bev=0)
    for i in range(6): x = -1.25 + i * 0.5; m.tube('seil', [(x, 2.3, 0.62), (x + 0.01, 2.08, 0.62)], 0.008, 4, False); (m.blob('blatt3' if i % 2 else 'leder', (x, 1.93, 0.62), (0.075, 0.17, 0.06), 1, 0.2) if i % 3 else krug(m, x, 1.8, 0.62, 0.8, 'kupfer')) # hängende Kräuter, Würste, Krüge
    fass(m, -1.0, 0, -0.5, 0.32, 0.8); sack(m, -0.25, 0, -0.55, 1.1, 0.6); sack(m, 0.28, 0, -0.42, 0.95, 2, 0.1, 'leinen2'); m.box('wood', 0.7, 0.5, 0.5, 1.05, 0.25, -0.5, ry=0.15, bev=0.03); korb(m, 1.05, 0.5, -0.5, 'kohl', 1.1); sack(m, 1.95, 0, 0.55, 1, 1, -0.06, 'leinen', True); m.lathe('hay', [(0.17, 0.52), (0.001, 0.58)], 8, 1.95, 0.05, 0.55)
    m.out()
def schreiber():
    m = M('schreiber', 9); gestell(m, 'tuch_blau', 'tuch_ocker'); y = 0.945; r = m.r
    for i in range(7): rolle(m, -1.12 + 0.02 * (i % 2), y + 0.035 + 0.058 * (i // 4 + (i // 6)), 0.5 + 0.075 * (i % 4) + 0.035 * (i // 4), 0.42, 0.034, siegel=i % 2 == 0) # gestapelte Rollen
    for i in range(6): m.box(('papier', 'papier2')[i % 2], 0.3, 0.012, 0.4, -0.45, y + 0.008 + i * 0.013, 0.7, ry=r.uniform(-0.12, 0.12), bev=0)
    m.box('tinte', 0.2, 0.002, 0.01, -0.45, y + 0.083, 0.62, bev=0); [m.box('tinte', 0.19 - 0.03 * (i % 2), 0.002, 0.008, -0.46, y + 0.083, 0.66 + i * 0.035, bev=0) for i in range(5)]
    for i in range(3): x = -0.02 + i * 0.15; m.lathe('tinte' if i % 2 else 'ton2', [(0.05, 0), (0.055, 0.05), (0.025, 0.07), (0.028, 0.09), (0.001, 0.088)], 8, x, y, 0.8 - 0.05 * i)
    for i in range(4): m.push(0.02 + i * 0.1, y + 0.08, 0.78 - 0.03 * i, 0.3 * (i % 2), i * 0.8, 0.25 - 0.12 * i); m.tube('wax', [(0, 0, 0), (0, 0.13, 0), (0.02, 0.3, 0)], [0.005, 0.006, 0.002], 4); m.tri2('wax', (0.0, 0.1, 0), (0.05, 0.2, 0), (0.025, 0.33, 0)); m.tri2('wax', (0.0, 0.1, 0), (0.025, 0.33, 0), (-0.03, 0.2, 0)); m.pop() # Federn
    for i in range(6): m.box('siegel' if i % 3 else 'moos', 0.026, 0.026, 0.19, 0.62 + 0.04 * i, y + 0.016, 0.8, ry=r.uniform(-0.1, 0.1), bev=0.006) # Siegellack
    for i in range(3): m.lathe('wood_dark', [(0.032, 0), (0.034, 0.03), (0.016, 0.05), (0.03, 0.12), (0.001, 0.14)], 8, 1.0 + 0.13 * i, y, 0.74 + 0.04 * (i % 2)); m.lathe('gold', [(0.036, -0.004), (0.036, 0.012)], 8, 1.0 + 0.13 * i, y + 0.003, 0.74 + 0.04 * (i % 2)) # Petschaften
    m.box('wood_dark', 0.36, 0.2, 0.26, 1.35, y + 0.1, 0.55, ry=-0.3, bev=0.015); m.box('gold', 0.05, 0.07, 0.01, 1.31, y + 0.12, 0.68, ry=-0.3, bev=0)
    # Aushängeschild mit Feder und Siegel, Regal mit Fächern an der Rückseite
    m.beam('iron', (0.0, 2.3, 0.98), (0.0, 2.3, 1.42), 0.035, bev=0)
    for s in (-1, 1): m.beam('iron', (s * 0.17, 2.3 - 0.02, 1.3), (s * 0.17, 2.06, 1.3), 0.012, bev=0)
    m.beam('iron', (-0.2, 2.29, 1.3), (0.2, 2.29, 1.3), 0.03, bev=0); m.box('wood', 0.62, 0.42, 0.05, 0, 1.85, 1.3, bev=0.015); m.box('wood_dark', 0.68, 0.05, 0.07, 0, 2.06, 1.3, bev=0.008); m.box('wood_dark', 0.68, 0.05, 0.07, 0, 1.64, 1.3, bev=0.008)
    for f in (1, -1): m.push(0, 1.85, 1.3, 0, 0 if f > 0 else PI, 0); m.box('papier', 0.34, 0.24, 0.008, -0.05, 0, 0.03, rz=0.06, bev=0); m.lathe('siegel', [(0.055, 0), (0.05, 0.015), (0.001, 0.018)], 9, 0.12, -0.08, 0.034, rx=PI / 2); m.pop()
    for k in range(4): m.box('wood_dark', 1.5, 0.035, 0.3, 0.5, 0.95 + k * 0.32, -0.78, bev=0.006)
    for k in range(6): m.box('wood_dark', 0.035, 0.98, 0.3, -0.25 + k * 0.3, 1.43, -0.78, bev=0.006)
    m.box('schatten', 1.48, 0.95, 0.02, 0.5, 1.43, -0.93, bev=0)
    for k in range(15):
        if r.random() < 0.25: continue
        gx, gy = -0.1 + 0.3 * (k % 5), 1.0 + 0.32 * (k // 5)
        for j in range(r.choice((1, 2, 3))): rolle(m, gx + (j - 1) * 0.075, gy + 0.005 + 0.06 * (j == 1) * 0, -0.76 + r.uniform(-0.02, 0.05), 0.27, 0.032, PI / 2, PI / 2, False)
    m.box('wood2', 0.42, 0.045, 0.32, -0.95, 0.46, -0.35, bev=0.01); [m.beam('wood_dark', (-0.95 + sx * 0.16, 0.45, -0.35 + sz * 0.11), (-0.95 + sx * 0.2, 0, -0.35 + sz * 0.15), 0.045, bev=0) for sx in (-1, 1) for sz in (-1, 1)]
    m.box('wood', 0.62, 0.42, 0.44, -1.98, 0.21, 0.4, ry=0.2, bev=0.03); [rolle(m, -1.98 + 0.1 * (i % 3) - 0.1, 0.46 + 0.05 * (i // 3), 0.36 + 0.08 * (i % 2), 0.4, 0.035, 0.2 + PI / 2, siegel=i % 2 > 0) for i in range(5)]
    m.out()

# ------------------------------------------------------------------ Umgestürzter Karren mit verstreuter Ladung (liegt auf der Seite, Ladefläche zeigt nach +z)
def karren():
    m = M('karren', 11); r = m.r; m.push(0, 0.78, -0.2, 1.32, 0, 0.05) # Wagen um die Längsachse gekippt
    for k in range(6): m.box(('wood', 'wood2')[k % 2], 2.7, 0.06, 0.235, r.uniform(-0.05, 0.05), 0, -0.62 + k * 0.25, bev=0.012)
    for s in (-1, 1):
        for k in range(2):
            if s > 0 or k == 0: m.box(('wood2', 'wood')[k], 2.7, 0.22, 0.05, 0, 0.18 + k * 0.25, s * 0.78, bev=0.012)
        for x in (-1.25, -0.42, 0.42, 1.25): m.box('wood_dark', 0.08, 0.62, 0.06, x, 0.27, s * 0.83, bev=0.01)
        m.box('wood_dark', 2.8, 0.13, 0.12, 0, -0.1, s * 0.45, bev=0.015)
    m.box('wood2', 0.05, 0.4, 1.5, -1.35, 0.22, 0, bev=0.012); m.box('iron', 0.1, 0.1, 2.1, 0, -0.2, 0, bev=0.01)
    rad(m, 0.62, 0, -0.2, -1.02, 0, 0, 0.4); m.beam('wood_dark', (1.3, -0.05, -0.4), (3.0, 0.05, -0.33), 0.09, bev=0.012); m.beam('wood_dark', (1.3, -0.05, 0.4), (2.25, 0.02, 0.36), 0.09, bev=0.012); m.pop()
    rad(m, 0.62, 1.55, 0.1, 1.05, PI / 2 - 0.12, 0.4, 0, fehlt=(3, 4, 5)) # abgesprungenes Rad liegt da
    fass(m, -0.35, 0.33, 0.95, 0.34, 0.86, PI / 2, 0.5, 0); fass(m, -1.75, 0, 0.35, 0.34, 0.86); fass(m, 0.75, 0.3, 0.55, 0.31, 0.78, PI / 2, 2.0, 0)
    sack(m, -1.2, 0, 0.75, 1.15, 0.4, 0.12); sack(m, -1.55, 0.16, 1.1, 1.05, 1, 1.45, 'leinen2'); sack(m, 0.25, 0, 0.2, 1.1, 2, -0.1)
    for i in range(17): a = r.random() * TAU; q = r.random() ** 0.5; m.blob('apfel' if i % 4 else 'kohl', (0.35 + cos(a) * q * 1.2, 0.06 if i % 4 else 0.1, 1.45 + sin(a) * q * 0.55), 0.06 if i % 4 else 0.12, 1, 0.08)
    for a, b in (((-0.7, 0.9, 0.0), (-1.1, 1.65, 0.55)), ((0.15, 1.1, -0.05), (0.0, 1.95, 0.5)), ((0.62, 0.7, 0.1), (0.95, 1.4, 0.75))): # Pfeile stecken im Wagenboden
        a, b = Vector(a), Vector(b); m.beam('wood', a, b, 0.018, bev=0); d = (b - a).normalized()
        for t in range(3): n = d.orthogonal().normalized(); n.rotate(Matrix.Rotation(t * TAU / 3, 3, d)); m.tri2('tuch_creme', b - d * 0.2, b - d * 0.02 + n * 0.05, b)
    m.out()

# ------------------------------------------------------------------ Turmruine (innen begehbar, Bresche bei Winkel BR, Rückseite +z trägt einen Zettel)
BR = 2.45
def ruine():
    m = M('ruine', 17); r = m.r; n = 15; R0, R1, H = 2.3, 2.9, 0.5
    d = lambda a: abs((a - BR + PI) % TAU - PI)
    top = lambda a: 1.15 + 5.2 * min(1, max(0, d(a) - 0.42) / 1.9) ** 0.85 + 0.55 * sin(a * 3 + 1) + 0.3 * sin(a * 7)
    fen = lambda a, y: abs((a - 5.15 + PI) % TAU - PI) < 0.24 and 2.55 < y < 4.1
    krone = {}
    for k in range(13):
        y = k * H; off = 0.5 * (k % 2) + 0.5 # Fugen versetzt
        quaderring(m, R0, R1 + (0.09 if k == 0 else 0), y - (0.1 if k == 0 else 0), H + (0.1 if k == 0 else 0), n, off, skip=lambda a: d(a) < 0.44 or y + H * 0.6 > top(a) or fen(a, y + H / 2), bev=0.05, mats=('stone', 'stone2', 'stone2', 'stone', 'stone_dark'), merk=krone)
    m.lathe('stone_dark', [(R1 - 0.05, -0.05), (R1 - 0.05, 0.03), (0.001, 0.035)], 20) # Bodenplatte
    # Kragsteine und Balkenstümpfe eines fehlenden Bodens
    for a, L in ((-0.6, 1.5), (0.05, 2.3), (0.65, 0.9)): p = Vector((sin(a) * 2.45, 3.05, cos(a) * 2.45)); q = Vector((sin(a) * (2.45 - L), 3.05 - 0.05 * L, cos(a) * (2.45 - L))); m.beam('wood_dark', p, q, 0.2, 0.24, bev=0.03, jit=0.02); m.box('stone_dark', 0.4, 0.3, 0.42, *(p + Vector((-sin(a) * 0.2, -0.28, -cos(a) * 0.2))), ry=a, bev=0.05)
    for i in range(4): m.box(('wood', 'wood2')[i % 2], 1.75 - 0.24 * i, 0.055, 0.24, -0.42 + 0.06 * i, 3.18, 1.95 - i * 0.25, ry=0.0 + r.uniform(-0.05, 0.05), rz=-0.02, bev=0.012)
    for i in range(7): a = 5.95 + i * 0.32 + 0.0; y = 0.3 + i * 0.0; # Rest der Wendeltreppe an der Innenwand
    for i in range(6): a = 3.9 + i * 0.2; m.box('stone2', 0.62, 0.2, 0.62, sin(a) * 2.05, 0.22 + i * 0.27, cos(a) * 2.05, ry=a, bev=0.035, jit=0.015)
    # Schutt: große Brocken neben der Bresche, kleinere davor; der Weg bleibt frei
    for i in range(18):
        s = -1 if i % 2 else 1; a = BR + s * (0.50 + 0.36 * r.random()); q = 2.6 + 1.25 * r.random(); w = 0.62 - 0.36 * r.random(); y = w * 0.24 + (0.36 if q < 2.95 else 0) ; m.box(('stone', 'stone2', 'stone_dark')[i % 3], w, w * 0.62, w * 0.75, sin(a) * q, y, cos(a) * q, r.uniform(-0.35, 0.35), r.random() * 3, r.uniform(-0.3, 0.3), bev=0.05, jit=0.03)
    for i in range(12): a = BR + r.uniform(-0.34, 0.34) * 1.0; q = 2.5 + 2.2 * r.random(); w = 0.09 + 0.1 * r.random(); m.box('stone2', w, w * 0.6, w * 0.8, sin(a) * q, w * 0.25, cos(a) * q, 0.2, r.random() * 3, 0.1, bev=0.02)
    for i, (k, y) in enumerate(sorted(krone.items())):
        if y > max(krone.get(k - 1, 0), krone.get(k + 1, 0)) and i % 2 == 0: a = k / 2 / n * TAU; m.blob('moos' if i % 4 else 'moos2', (sin(a) * 2.62, y, cos(a) * 2.62), (0.33, 0.055, 0.22), 1, 0.2, ry=a)
    m.out()

# ------------------------------------------------------------------ Hohler Stamm der alten Eiche mit Wurzeln und runder Steinbank
def eiche():
    m = M('eiche', 23); r = m.r; n = 44; H = 3.3; hoehle = 1.15 # Winkel der Höhlung
    def rad_(a, y): t = y / H; return (0.80 + 0.62 * (1 - t) ** 2.4) * (1 + (0.13 * sin(a * 5 + y * 0.9) + 0.05 * sin(a * 3 + 1)) * (1.05 - 0.45 * t))
    rows = [0, 0.3, 0.7, 1.15, 1.65, 2.15, 2.7, H]; P = [] # gefurchte Rinde: Rippen und Rillen wechseln sich ab
    for i, y in enumerate(rows): P.append([Vector((sin(a) * q, y - (0.15 if y == 0 else 0) + r.uniform(-0.09, 0.09) * (0 < i < 7), cos(a) * q)) for k in range(n) for a in [(k + 0.35 * sin(y * 2.1 + k * 1.7)) / n * TAU] for q in [rad_(a, y) * (1.055 if k % 2 else 0.95)]])
    for i in range(len(rows) - 1):
        for k in range(n): k2 = (k + 1) % n; m.add(('rinde', 'rinde3', 'rinde', 'rinde2')[(k * 5 + i * 3 + k // 3) % 4], [P[i][k], P[i][k2], P[i + 1][k2], P[i + 1][k]], [(0, 1, 2, 3)])
    hr = 1.13; m.push(sin(hoehle) * hr, 1.32, cos(hoehle) * hr, 0, hoehle, 0); O = lambda t, f=1.0, z=0.0: (cos(t) * 0.27 * f * (1 - 0.25 * sin(t)), sin(t) * 0.47 * f, z + 0.03 - 0.13 * sin(t))
    m.tube('rinde3', [O(i / 14 * TAU, 1.12 + 0.07 * sin(i % 14 * 2.3), -0.02) for i in range(15)], [0.115 + 0.025 * sin(i % 14 * 1.9) for i in range(15)], 6, False)
    m.add('schatten', [(0, 0, -0.02)] + [O(i / 14 * TAU, 1.02, -0.06) for i in range(14)], [(0, i + 1, (i + 1) % 14 + 1) for i in range(14)]); m.box('rinde2', 0.5, 0.1, 0.3, 0, -0.4, 0.05, bev=0.03)
    for i in range(4): rolle(m, -0.12 + 0.075 * i, -0.315 + 0.055 * (i % 2), 0.08, 0.26, 0.03, PI / 2 + 0.25 * (i - 1.5), siegel=True)
    m.box('papier', 0.17, 0.012, 0.12, 0.1, -0.34, 0.17, 0.12, 0.5, 0, bev=0); m.pop()
    for k in range(9): # Wurzeln
        a = k / 9 * TAU + r.uniform(-0.15, 0.15); L = 1.5 + r.random() * 0.55; b = a + r.uniform(-0.4, 0.4); m.tube(('rinde', 'rinde3')[k % 2], [(sin(a) * 0.95, 0.62, cos(a) * 0.95), (sin(a) * 1.32, 0.24, cos(a) * 1.32), (sin((a + b) / 2) * L, 0.09, cos((a + b) / 2) * L), (sin(b) * (L + 0.3), -0.06, cos(b) * (L + 0.3))], [0.27, 0.19, 0.11, 0.04], 7, False)
    # Bankring aus Steinen, an zwei Stellen gebrochen, Erde darin
    offen = lambda a: abs((a - 4.1 + PI) % TAU - PI) < 0.3 or abs((a - 0.35 + PI) % TAU - PI) < 0.17
    quaderring(m, 2.13, 2.52, -0.05, 0.37, 16, 0.5, skip=offen, bev=0.035, mats=('stone_dark', 'stone2')); quaderring(m, 2.05, 2.6, 0.32, 0.13, 16, 0.0, skip=offen, bev=0.03, mats=('stone', 'stone2', 'stone'))
    m.box('stone2', 0.7, 0.13, 0.5, sin(4.1) * 2.75, 0.1, cos(4.1) * 2.75, 0.25, 0.7, 0.1, bev=0.03); m.lathe('earth', [(2.2, 0.02), (1.7, 0.17), (1.0, 0.3)], 20, jit=0.02)
    for i in range(10): a = r.random() * TAU; m.blob(('moos', 'moos2')[i % 2], (sin(a) * (1.55 + 0.4 * r.random()), 0.2, cos(a) * 1.7), (0.26, 0.07, 0.2), 1, 0.2)
    m.out()

# ------------------------------------------------------------------ Brunnen: Rand r 1,08–1,5, offen nach unten
def brunnen():
    m = M('brunnen', 29); r = m.r
    quaderring(m, 1.06, 1.5, -0.12, 0.44, 13, 0.5, bev=0.05); quaderring(m, 1.06, 1.47, 0.32, 0.36, 13, 0.0, bev=0.05); quaderring(m, 1.02, 1.58, 0.68, 0.17, 11, 0.3, bev=0.045, mats=('stone', 'stone2'))
    for i in range(9): a = (0.3, 0.9, 1.9, 2.6, 3.3, 4.2, 5.1, 5.6, 2.3)[i]; lo = i % 3 == 2; m.blob(('moos', 'moos2')[i % 2], (sin(a) * (1.5 if lo else 1.34), 0.3 if lo else 0.85, cos(a) * (1.5 if lo else 1.34)), (0.3, 0.16, 0.1) if lo else (0.3, 0.05, 0.17), 1, 0.18, ry=a)
    for s in (-1, 1):
        m.beam('wood_dark', (s * 1.36, 0.8, 0), (s * 1.3, 2.75, 0), 0.2, 0.2, bev=0.03); m.box('stone_dark', 0.36, 0.2, 0.36, s * 1.36, 0.92, 0, bev=0.04)
        for z in (-1, 1): m.beam('wood', (s * 1.33, 1.95, 0), (s * 1.31, 2.5, z * 0.62), 0.09, 0.1, bev=0.012)
        m.beam('wood', (s * 1.31, 2.52, -1.02), (s * 1.31, 2.52, 1.02), 0.13, 0.13, bev=0.018)
        for z in (-1, 1): m.beam('wood', (s * 1.31, 2.5, z * 1.1), (s * 1.31, 3.42, 0), 0.11, 0.11, bev=0.015)
        m.box('iron', 0.26, 0.09, 0.26, s * 1.325, 1.93, 0, bev=0.01)
    # Dach: geschwungene Schindelreihen, First mit Moos
    prof = [(1.42, 2.24), (1.12, 2.44), (0.84, 2.70), (0.56, 3.0), (0.28, 3.32), (0.02, 3.6)]
    for s in (-1, 1):
        for i in range(5):
            (z0, y0), (z1, y1) = prof[i], prof[i + 1]; L = math.hypot(z1 - z0, y1 - y0) + 0.09; an = math.atan2(y1 - y0, z0 - z1); k = 7; w = 3.5 / k
            for j in range(k): m.box(('roof', 'roof_dark', 'wood2')[(j * 3 + i * 5) % 7 % 3], w - 0.012, 0.045, L, -1.75 + w * (j + 0.5) + (0.02 if i % 2 else -0.02), (y0 + y1) / 2 + r.uniform(0, 0.02), s * (z0 + z1) / 2, rx=s * an, bev=0.0, rz=r.uniform(-0.01, 0.01))
        for x in (-1.72, 1.72): [m.beam('wood_dark', (x, prof[i][1] - 0.05, s * prof[i][0]), (x, prof[i + 1][1] - 0.05, s * prof[i + 1][0]), 0.07, 0.12, bev=0) for i in range(5)]
    m.beam('wood_dark', (-1.85, 3.63, 0), (1.85, 3.63, 0), 0.16, 0.13, bev=0.025)
    for i in range(6): m.blob(('moos', 'moos2')[i % 2], (-1.3 + i * 0.5, 3.35 - 0.33 * (i % 3), (0.32 + 0.27 * (i % 3)) * (1 if i % 2 else -1)), (0.28, 0.05, 0.2), 1, 0.2, rx=(1 if i % 2 else -1) * 0.8)
    # Haspel mit Kurbel
    m.lathe('wood', [(0.13, -1.2), (0.13, 1.2)], 9, 0, 1.93, 0, rz=PI / 2); m.lathe('seil', [(0.15, -0.3), (0.175, -0.24), (0.175, 0.2), (0.15, 0.28)], 9, 0, 1.93, 0, rz=PI / 2); m.beam('iron', (1.2, 1.93, 0), (1.62, 1.93, 0), 0.05, bev=0); m.beam('iron', (1.6, 1.93, 0), (1.6, 1.62, 0.2), 0.05, bev=0); m.beam('wood_dark', (1.57, 1.62, 0.2), (1.85, 1.62, 0.2), 0.065, bev=0.01)
    m.push(0.5, 0.85, 1.28, 0, 0.4); m.lathe('wood2', [(0.13, 0), (0.17, 0.3), (0.15, 0.3), (0.12, 0.05), (0.001, 0.05)], 10); [m.lathe('iron', [(0.135 + 0.036 * t / 0.3 + 0.004, t), (0.14 + 0.036 * t / 0.3 + 0.004, t + 0.03)], 10) for t in (0.05, 0.22)]; m.tube('iron', [(-0.16, 0.28, 0), (-0.13, 0.42, 0.1), (0, 0.48, 0.14), (0.13, 0.42, 0.1), (0.16, 0.28, 0)], 0.01, 4); m.pop() # Eimer auf dem Rand
    m.out()

# ------------------------------------------------------------------ Efeu: Matte 2,4 × 3 m, Rückseite an der Wand (z = 0), wächst aus dem Boden
def efeu():
    m = M('efeu', 31); r = m.r; orte = []
    for i in range(6): # Blätter folgen den Ranken
        p = Vector((-0.6 + i * 0.24, -0.1, 0.03)); pts = [p]; n = (5, 7, 6, 7, 6, 4)[i]
        for k in range(n): p = p + Vector((r.uniform(-0.16, 0.16) + (i - 2.5) * 0.07, 0.40 + r.random() * 0.06, 0)); pts.append(p)
        m.tube('stiel', pts, [0.028 - 0.024 * k / n for k in range(n + 1)], 3, False)
        for k in range(1, n + 1):
            for q in range(4): t = r.random(); orte.append((pts[k - 1].lerp(pts[k], t), k / n))
            if r.random() < 0.6: e = pts[k] + Vector((r.choice((-1, 1)) * r.uniform(0.2, 0.42), r.uniform(-0.05, 0.25), 0)); m.tube('stiel', [pts[k], e], [0.01, 0.004], 3, False); orte += [(pts[k].lerp(e, t), k / n) for t in (0.5, 0.8, 1.05)]
    for c, t in orte:
        o = c + Vector((r.uniform(-0.15, 0.15), r.uniform(-0.12, 0.12), 0.04 + 0.12 * r.random() * (1 - t * 0.7))); o.y = max(o.y, 0.04); s = (0.15 + 0.09 * r.random()) * (1.15 - 0.45 * t); R = Euler((r.uniform(-0.7, 0.0), r.uniform(-0.5, 0.5), r.uniform(-0.7, 0.7) + PI), 'ZXY').to_matrix()
        L = [(0, -0.3, 0.1), (0.66, -0.22, -0.1), (0.34, 0.42, 0), (0, 1.0, -0.1), (-0.34, 0.42, 0), (-0.66, -0.22, -0.1)]; m.add(r.choice(('blatt', 'blatt', 'blatt2', 'blatt2', 'blatt3')), [o + R @ (Vector(q) * s) for q in L], [(0, 1, 2, 3), (0, 3, 4, 5)])
    m.out()

# ------------------------------------------------------------------ Farn mit leuchtenden Pilzen
def pilze():
    m = M('pilze', 37); r = m.r
    for x, z, h, R, k in ((0.0, 0.1, 0.44, 0.2, 8), (0.27, 0.2, 0.28, 0.135, 7), (-0.22, 0.26, 0.2, 0.1, 7), (0.1, 0.38, 0.13, 0.07, 6), (-0.06, -0.16, 0.3, 0.12, 7)):
        lx, lz = r.uniform(-0.06, 0.06), r.uniform(-0.03, 0.08); m.tube('pilzstiel', [(x, -0.04, z), (x + lx * 0.3, h * 0.5, z + lz * 0.3), (x + lx, h, z + lz)], [R * 0.26, R * 0.16, R * 0.18], 6, False); q = (x + lx, h, z + lz)
        m.lathe('pilz', [(R * 0.98, -R * 0.24), (R, -R * 0.1), (R * 0.82, R * 0.3), (R * 0.45, R * 0.62), (0.001, R * 0.72)], k, *q); m.lathe('rune', [(R * 0.12, R * 0.02), (R * 0.97, -R * 0.24)], k, *q) # Lamellen leuchten
        for j in range(3): a = j * 2.2 + x * 9; m.lathe('rune', [(R * 0.12, -0.004), (0.001, R * 0.06)], 5, q[0] + sin(a) * R * 0.62, q[1] + R * 0.46, q[2] + cos(a) * R * 0.62, rx=0.5, ry=a)
    for f in range(6): # Wedel, nach hinten geneigt
        a = PI + (f - 2.5) * 0.62 + r.uniform(-0.15, 0.15); L = 0.7 + r.random() * 0.35; d = Vector((sin(a), 0, cos(a))); s = Vector((cos(a), 0, -sin(a))); c = Vector((-0.12, 0, -0.32)); at = lambda t: c + d * L * t + Vector((0, 0.62 * L * sin(t * 2.35), 0)); n = 9
        for i in range(n):
            t = (i + 0.4) / n; p, q = at(t), at(min(1, t + 0.075)); w = 0.22 * L * sin((t + 0.13) * 2.65)
            for e in (-1, 1): m.tri2('farn2' if i > 5 else 'farn', p, p + (q - p) * 0.9 + s * e * w + Vector((0, -0.18 * w, 0)), q)
        m.tube('farn', [at(0), at(0.35), at(0.7), at(1)], [0.012, 0.01, 0.007, 0.003], 3, False)
    m.out()

# ------------------------------------------------------------------ Wandquelle: Maske mit gespitzten Ohren, halbrundes Becken (Rückseite z = 0)
def quelle():
    m = M('quelle', 41); r = m.r
    for i in range(9): # Bogen aus Keilsteinen
        a = PI * (i + 0.5) / 9; m.box(('stone', 'stone2')[i % 2], 0.36, 0.34 if i != 4 else 0.46, 0.34 if i != 4 else 0.42, cos(a) * 0.98, 1.42 + sin(a) * 0.98, 0.15, rz=a - PI / 2, bev=0.035)
    for s in (-1, 1): [m.box(('stone2', 'stone')[k % 2], 0.42 - 0.05 * (k % 2), 0.36, 0.32, s * 0.98, 0.18 + k * 0.365, 0.15, bev=0.035) for k in range(4)]
    m.box('stone_dark', 1.66, 2.2, 0.1, 0, 1.15, 0.03, bev=0)
    # Gesicht
    S = 'stone2'; m.push(0, 1.5, 0.08); m.blob(S, (0, 0, 0.06), (0.36, 0.44, 0.24), 2, 0.02); m.blob(S, (0, 0.0, 0.3), (0.075, 0.15, 0.09), 1, 0.03) # Nase
    for s in (-1, 1): m.blob(S, (s * 0.15, 0.13, 0.25), (0.14, 0.045, 0.08), 1, 0.03, rz=-s * 0.35); m.blob('schatten', (s * 0.14, 0.045, 0.245), (0.06, 0.035, 0.04), 1, 0); m.blob(S, (s * 0.2, -0.13, 0.22), (0.1, 0.09, 0.08), 1, 0.03); m.lathe(S, [(0.001, -0.05), (0.13, 0.0), (0.19, 0.12), (0.15, 0.13), (0.05, 0.02)], 9, s * 0.42, 0.06, 0.08, rx=PI / 2 - 0.2, ry=s * 0.5, rz=0)
    m.lathe(S, [(0.13, -0.02), (0.125, 0.05), (0.085, 0.07), (0.075, 0.0)], 10, 0, -0.24, 0.235, rx=PI / 2 + 0.1); m.lathe('schatten', [(0.08, 0.0), (0.001, 0.0)], 10, 0, -0.24, 0.245, rx=PI / 2 + 0.1); m.pop()
    for i in range(7): a = -PI / 2 + PI * (i + 0.5) / 7; m.box(('stone', 'stone2', 'stone_dark')[i % 3], 0.44, 0.62, 0.2, sin(a) * 0.9, 0.29, 0.25 + cos(a) * 0.85, ry=a, bev=0.04); m.box(('stone2', 'stone')[i % 2], 0.47, 0.1, 0.29, sin(a) * 0.9, 0.63, 0.25 + cos(a) * 0.85, ry=a, bev=0.03)
    for i in range(8): a = -1.4 + i * 0.4; m.blob(('moos', 'moos2')[i % 2], (sin(a) * 0.92, 0.68 if i % 3 else 0.2, 0.27 + cos(a) * (0.86 if i % 3 else 0.98)), (0.18, 0.05, 0.12) if i % 3 else (0.16, 0.16, 0.05), 1, 0.2, ry=a)
    m.out()

# ------------------------------------------------------------------ Versteck des Boten: Schreibtisch an der Wand (Rückseite z = 0, Breite 1,7), Kessel zum Öffnen der Siegel, Brieffächer, Leine
def bote():
    m = M('bote', 43); r = m.r; T = 0.8
    for k in range(3): m.box(('wood', 'wood2')[k % 2], 1.7, 0.055, 0.235, 0, T - 0.03, 0.16 + k * 0.24, bev=0.012)
    for x in (-0.74, 0.74): [m.beam('wood_dark', (x, 0, z), (x * 0.97, T - 0.05, z), 0.085, bev=0.012) for z in (0.12, 0.66)]; m.beam('wood_dark', (x, 0.22, 0.12), (x, 0.22, 0.66), 0.055, bev=0)
    m.beam('wood_dark', (-0.74, 0.22, 0.4), (0.74, 0.22, 0.4), 0.06, bev=0)
    for k in range(4): m.box('wood_dark', 1.36, 0.03, 0.26, -0.12, 1.28 + k * 0.23, 0.13, bev=0.005) # Fächer
    for k in range(7): m.box('wood_dark', 0.03, 0.72, 0.26, -0.8 + k * 0.227, 1.625, 0.13, bev=0.005)
    m.box('schatten', 1.34, 0.7, 0.02, -0.12, 1.625, 0.01, bev=0)
    for k in range(18):
        gx, gy = -0.687 + 0.227 * (k % 6), 1.3 + 0.23 * (k // 6); c = r.random()
        if c < 0.45: [rolle(m, gx + (j - 0.5) * 0.075, gy + 0.03, 0.14 + r.uniform(0, 0.05), 0.23, 0.03, PI / 2, PI / 2, False) for j in range(2)]
        elif c < 0.8: [m.box(('papier', 'papier2')[j % 2], 0.15, 0.012, 0.2, gx, gy + 0.004 + j * 0.013, 0.15, ry=r.uniform(-0.1, 0.1), bev=0) for j in range(r.randint(2, 6))]
    # Dreibein mit Kessel über einer Kerze, geöffneter Brief im Dampf
    m.push(0.5, T, 0.38); [m.beam('iron', (sin(a) * 0.17, 0, cos(a) * 0.17), (sin(a) * 0.12, 0.21, cos(a) * 0.12), 0.016, bev=0) for a in (0.4, 2.5, 4.6)]; m.lathe('iron', [(0.11, 0.2), (0.135, 0.2), (0.135, 0.215), (0.11, 0.215)], 10)
    m.lathe('kupfer', [(0.09, 0.215), (0.145, 0.25), (0.155, 0.32), (0.12, 0.4), (0.06, 0.425), (0.06, 0.44), (0.001, 0.46)], 11); m.tube('kupfer', [(0.12, 0.3, 0), (0.21, 0.34, 0), (0.24, 0.43, 0)], [0.035, 0.025, 0.018], 6); m.tube('iron', [(-0.1, 0.4, 0), (-0.09, 0.53, 0), (0, 0.57, 0), (0.09, 0.53, 0), (0.1, 0.4, 0)], 0.009, 4); m.lathe('wax', [(0.032, 0), (0.03, 0.07), (0.001, 0.068)], 8); m.pop()
    for i, (x, z, a) in enumerate(((-0.45, 0.45, 0.2), (-0.12, 0.52, -0.25), (-0.6, 0.22, 0.7), (0.12, 0.3, 0.4))): # aufgeklappte Briefe mit abgelöstem Siegel
        m.push(x, T + 0.004 + 0.004 * i, z, 0, a); m.box(('papier', 'papier2')[i % 2], 0.25, 0.006, 0.17, bev=0); m.box('papier2', 0.25, 0.006, 0.09, 0, 0.026, -0.11, rx=0.6, bev=0); [m.box('tinte', 0.2 - 0.05 * (k == 3), 0.002, 0.007, -0.01, 0.005, -0.05 + 0.03 * k, bev=0) for k in range(4)]; m.lathe('siegel', [(0.028, 0), (0.026, 0.01), (0.001, 0.012)], 8, 0.09, 0.004, 0.1); m.pop()
    m.beam('iron', (-0.3, T + 0.012, 0.3), (-0.12, T + 0.012, 0.22), 0.022, 0.006, bev=0); m.beam('wood_dark', (-0.38, T + 0.016, 0.335), (-0.3, T + 0.016, 0.3), 0.026, 0.02, bev=0.004) # Messer
    m.lathe('tinte', [(0.04, 0), (0.044, 0.045), (0.02, 0.06), (0.001, 0.058)], 8, -0.75, T, 0.42)
    # Leine mit trocknenden Briefen über dem Tisch
    L = lambda t: Vector((-0.95 + 1.95 * t, 2.32 - 0.5 * t * (1 - t), 0.34 - 0.1 * sin(PI * t))); m.tube('seil', [L(t / 8) for t in range(9)], 0.006, 4, False)
    for i in range(6): p = L(0.1 + i * 0.155); a = r.uniform(-0.12, 0.12); m.push(p.x, p.y, p.z, 0.05, r.uniform(-0.25, 0.25), a); m.box(('papier', 'papier2')[i % 2], 0.16, 0.23, 0.006, 0, -0.12, 0, bev=0); m.box('wood', 0.02, 0.06, 0.02, 0, 0, 0, bev=0); [m.box('tinte', 0.11, 0.007, 0.002, 0, -0.07 - 0.032 * k, 0.005, bev=0) for k in range(4)]; m.lathe('siegel', [(0.02, 0), (0.001, 0.008)], 7, 0.04, -0.2, 0.004, rx=PI / 2); m.pop()
    # Umhang, Hut und Botentasche am Haken, Stiefel darunter
    m.push(1.32, 0, 0.0); m.box('wood_dark', 0.62, 0.12, 0.05, 0, 1.86, 0.03, bev=0.012); [m.beam('iron', (x, 1.86, 0.04), (x, 1.9, 0.14), 0.02, bev=0) for x in (-0.2, 0.2)]
    def um(u, v): a = (u - 0.5) * 2.6; w = 0.07 + 0.25 * v ** 0.7; return (-0.2 + sin(a) * w, 1.88 - 1.28 * v, 0.02 + (cos(a) + 0.86) * w * 0.42 + 0.025 * sin(u * 34) * v)
    m.cloth(lambda u, v: um(u, 1 - v), 12, 5, lambda i, j: 'mantel', back=False)
    m.lathe('leder', [(0.24, 0), (0.25, 0.012), (0.12, 0.035), (0.11, 0.13), (0.05, 0.17), (0.001, 0.16)], 11, -0.2, 1.88, 0.17, rx=0.9); m.box('leder', 0.34, 0.26, 0.1, 0.2, 1.22, 0.08, bev=0.03); m.box('leder', 0.35, 0.16, 0.03, 0.2, 1.29, 0.14, rx=0.08, bev=0.01); m.box('gold', 0.05, 0.05, 0.015, 0.2, 1.22, 0.16, bev=0.006); m.tube('leder', [(0.05, 1.33, 0.08), (0.17, 1.86, 0.12), (0.23, 1.86, 0.12), (0.35, 1.33, 0.08)], 0.013, 4, False)
    for x in (-0.32, -0.1): m.lathe('leder', [(0.075, 0.04), (0.065, 0.16), (0.08, 0.34), (0.07, 0.34), (0.001, 0.3)], 9, x, 0, 0.2); m.blob('leder', (x, 0.05, 0.28), (0.07, 0.055, 0.13), 1, 0.03)
    m.pop(); m.out()

# ------------------------------------------------------------------ Vorratsstapel: Steinkugeln, Säcke, Fässer, Pfeilköcher (3 × 1,6 m, Rückseite −z)
def vorrat():
    m = M('vorrat', 47); r = m.r
    for x, z, y in [(-1.15 + 0.44 * i, 0.1 + 0.44 * j, 0.2) for i in range(3) for j in range(3)] + [(-0.93 + 0.44 * i, 0.32 + 0.44 * j, 0.52) for i in range(2) for j in range(2)] + [(-0.71, 0.54, 0.84)]: m.blob(r.choice(('stone', 'stone2', 'stone_dark')), (x, y, z - 0.1), 0.215, 2 if y > 0.8 else 1, 0.035)
    for x in (-1.42, 0.0): m.box('wood_dark', 0.09, 0.18, 1.5, x, 0.09, 0.45, bev=0.015)
    for z in (-0.26, 1.16): m.box('wood', 1.5, 0.16, 0.07, -0.71, 0.09, z, bev=0.012)
    fass(m, 0.55, 0, -0.1, 0.36, 0.92); fass(m, 1.32, 0, -0.16, 0.36, 0.92); fass(m, 0.94, 1.22, -0.5, 0.3, 0.76, PI / 2, 0, 0) # zwei stehen, eines liegt darüber
    sack(m, 1.15, 0, 0.55, 1.15, 0.3); sack(m, 0.62, 0, 0.62, 1.05, 1.2, 0.08, 'leinen2'); sack(m, 0.92, 0.42, 0.52, 1.0, 2, 1.35); sack(m, 1.62, 0, 0.42, 0.9, 0.3, -0.14, 'leinen2')
    m.push(0.2, 0, 0.95, 0.08, 0, 0.05); m.lathe('leder', [(0.12, 0), (0.15, 0.5), (0.13, 0.5), (0.11, 0.3), (0.001, 0.3)], 9)
    for i in range(9): a = i * 2.4; q = 0.03 * i ** 0.5; p = Vector((sin(a) * q, 0.3, cos(a) * q)); b = Vector((sin(a) * q * 1.7, 0.92 + 0.04 * (i % 3), cos(a) * q * 1.7)); m.beam('wood', p, b, 0.014, bev=0); m.tri2('tuch_creme', b - Vector((0, 0.18, 0)), b + Vector((sin(a) * 0.045, -0.02, cos(a) * 0.045)), b); m.tri2('tuch_rot', b - Vector((0, 0.18, 0)), b + Vector((-sin(a) * 0.045, -0.02, -cos(a) * 0.045)), b)
    m.pop(); m.out()

COL.update(roof=0x4a3a2a, roof_dark=0x3a2e22)
ALLE = dict(blide=blide, stand=stand, schreiber=schreiber, karren=karren, ruine=ruine, eiche=eiche, brunnen=brunnen, efeu=efeu, pilze=pilze, quelle=quelle, bote=bote, vorrat=vorrat)
namen = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
for n in namen or ALLE: ALLE[n]()
