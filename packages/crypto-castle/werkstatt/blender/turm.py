"""Modelle für Dezimalhof, Binärplatz und Hexadezimalturm.
Aufruf im Ordner crypto-castle:
  /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python blender/turm.py
Ergebnis: assets/blender/turm_*.glb. Vorderseite hier -y, im Spiel +z. Materialnamen siehe BL in src/engine.js, andere Namen werden matte Farbflächen.
"""
import bpy, math, os, random
from math import pi, sin, cos
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'blender'); os.makedirs(OUT, exist_ok=True)
FONT = '/System/Library/Fonts/Supplemental/Times New Roman Bold.ttf'
R = random.Random(7)

def lin(h):
    return tuple((v / 12.92) if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in (((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255))
COL = dict(wood=0x6f5236, wood2=0x5b432c, wood_dark=0x402d1d, iron=0x3d4048, stone=0x8d8f90, stone2=0x777a7d, stone_dark=0x585a5d, gold=0xd2a144, coal=0x1c1512, earth=0x3d3022, rune=0x58c4ea, wax=0xe6dabd, flame=0xffb347,
           kupfer=0x9a5130, blatt=0x3f6a35, blatt2=0x587c3c, blatt3=0x2c5240, buch1=0x5e2323, buch2=0x24443f, buch3=0x2b3558, buch4=0x6b5a2c, buch5=0x47302a, buch6=0x4a2c4c, papier=0xc9bb95, grund=0x14110f, leder=0x4a3020, lila=0x7a5aa0)
_m = {}
def mat(n):
    if n not in _m or _m[n].name not in bpy.data.materials:
        m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes.get('Principled BSDF'); b.inputs['Base Color'].default_value = (*lin(COL[n]), 1); _m[n] = m
    return _m[n]
def clear():
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
    for b in list(bpy.data.meshes): bpy.data.meshes.remove(b)
def fin(o, m, bev=0, seg=1):
    o.data.materials.clear(); o.data.materials.append(mat(m))
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = 0.6
    return o
def cube(sx, sy, sz, x=0, y=0, z=0, m='wood', rot=(0, 0, 0), bev=0.02):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z), rotation=rot); o = bpy.context.active_object; o.scale = (sx, sy, sz); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return fin(o, m, min(bev, sx / 3, sy / 3, sz / 3) if bev else 0)
def buch(b, d, h, x, y, z, m):  # nur die vier sichtbaren Seiten
    b /= 2; d /= 2; h /= 2; return mesh([(-b, -d, -h), (b, -d, -h), (b, d, -h), (-b, d, -h), (-b, -d, h), (b, -d, h), (b, d, h), (-b, d, h)], [(0, 1, 5, 4), (1, 2, 6, 5), (4, 5, 6, 7), (3, 0, 4, 7)], m, (x, y, z))
def cyl(r, d, x=0, y=0, z=0, m='wood', rot=(0, 0, 0), n=10, r2=None, bev=0):
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r2 is None else r2, depth=d, location=(x, y, z), rotation=rot); return fin(bpy.context.active_object, m, bev)
def torus(R_, r, x=0, y=0, z=0, m='iron', rot=(0, 0, 0), N=24, n=5):
    bpy.ops.mesh.primitive_torus_add(major_radius=R_, minor_radius=r, major_segments=N, minor_segments=n, location=(x, y, z), rotation=rot); return fin(bpy.context.active_object, m)
def ball(r, x=0, y=0, z=0, m='gold', s=10, k=6, sc=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=s, ring_count=k, radius=r, location=(x, y, z)); o = bpy.context.active_object; o.scale = sc; return fin(o, m)
def mesh(V, F, m, loc=(0, 0, 0), rot=(0, 0, 0)):
    d = bpy.data.meshes.new('n'); d.from_pydata(V, [], F); d.update(); o = bpy.data.objects.new('n', d); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = rot; bpy.context.view_layer.objects.active = o; return fin(o, m)
def lathe(P, n, m, x=0, y=0, z=0, rot=(0, 0, 0), a0=0.0):  # Profil [(r, z), …] von unten nach oben
    V = [(cos(a0 + 2 * pi * i / n) * r, sin(a0 + 2 * pi * i / n) * r, h) for r, h in P for i in range(n)]
    F = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(P) - 1) for i in range(n)]
    if P[0][0] > 0.02: F.append(tuple(reversed(range(n))))
    if P[-1][0] > 0.02: F.append(tuple((len(P) - 1) * n + i for i in range(n)))
    return mesh(V, F, m, (x, y, z), rot)
def text(s, size, x, y, z, m='gold', rot=(pi / 2, 0, 0), tief=0.03):
    bpy.ops.object.text_add(location=(x, y, z), rotation=rot); o = bpy.context.active_object; t = o.data; t.body = s; t.size = size; t.align_x = 'CENTER'; t.align_y = 'CENTER'; t.extrude = tief; t.resolution_u = 2; t.font = bpy.data.fonts.load(FONT, check_existing=True)
    bpy.ops.object.convert(target='MESH'); o = bpy.context.active_object; d = o.modifiers.new('d', 'DECIMATE'); d.decimate_type = 'DISSOLVE'; d.angle_limit = 0.12; return fin(o, m)
def cut(o, k, bev=True):
    b = o.modifiers.new('c', 'BOOLEAN'); b.operation = 'DIFFERENCE'; b.object = k; b.solver = 'EXACT'; bpy.context.view_layer.objects.active = o
    for md in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
    bpy.data.objects.remove(k)
def rohr(P, r, m, n=6):  # Rohr durch Punkte
    for a, b in zip(P, P[1:]):
        d = [b[i] - a[i] for i in range(3)]; l = math.hypot(*d); c = [(a[i] + b[i]) / 2 for i in range(3)]; cyl(r, l + r * 0.6, *c, m=m, n=n, rot=(0, math.acos(d[2] / l), math.atan2(d[1], d[0])))
def export(name):
    for o in bpy.context.scene.objects:
        if o.type == 'MESH':
            for p in o.data.polygons: p.use_smooth = False
    dg = bpy.context.evaluated_depsgraph_get(); n = 0
    for o in bpy.context.scene.objects:
        e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); n += len(me.loop_triangles); e.to_mesh_clear()
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'turm_' + name + '.glb'), export_format='GLB', use_selection=True, export_apply=True, export_yup=True); print('DREIECKE', name, n)

# ------------------------------------------------ Feuerschale auf Steinsockel, Ziffer eingemeißelt und vergoldet
def schale(z):
    clear(); r = random.Random(z + 3)
    cube(1.06, 1.06, 0.16, z=0.08, m='stone_dark', bev=0.04); cube(0.92, 0.92, 0.12, z=0.21, m='stone', bev=0.05)
    s = cyl(0.56, 0.92, z=0.72, m='stone2', n=4, r2=0.5, rot=(0, 0, pi / 4)); bpy.ops.object.transform_apply(rotation=True); b = s.modifiers.new('b', 'BEVEL'); b.width = 0.05; b.segments = 1; bpy.context.view_layer.objects.active = s; bpy.ops.object.modifier_apply(modifier='b')
    nei = math.atan((0.56 - 0.5) * cos(pi / 4) / 0.92); k = text(str(z), 0.74, 0, -0.375, 0.735, m='grund', rot=(pi / 2 - nei, 0, 0), tief=0.045); bpy.context.view_layer.objects.active = k
    for md in list(k.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
    cut(s, k); text(str(z), 0.74, 0, -0.355, 0.735, rot=(pi / 2 - nei, 0, 0), tief=0.018)
    cube(0.86, 0.86, 0.1, z=1.21, m='stone', bev=0.035); cube(0.7, 0.7, 0.06, z=1.285, m='stone_dark', bev=0.02)
    lathe([(0.2, 1.3), (0.13, 1.36), (0.16, 1.44), (0.42, 1.52), (0.6, 1.68), (0.66, 1.8), (0.7, 1.8), (0.7, 1.85), (0.62, 1.85), (0.55, 1.72), (0.02, 1.68)], 14, 'iron')
    torus(0.69, 0.03, z=1.85, m='gold', N=14, n=5)
    for i in range(4):
        a = pi / 4 + i * pi / 2; cube(0.07, 0.2, 0.07, cos(a) * 0.68, sin(a) * 0.68, 1.72, 'gold', (0.5, 0, a - pi / 2), 0.015)
    for i in range(16):
        a = r.random() * 6.3; q = 0.5 * math.sqrt(r.random()); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.09 + 0.06 * r.random(), location=(cos(a) * q, sin(a) * q, 1.74 + 0.1 * (1 - q / 0.5))); fin(bpy.context.active_object, 'coal')
    if z == 0: cyl(0.05, 0.7, 0.2, 0.1, 1.86, 'coal', (1.35, 0, 0.6), 6); cyl(0.045, 0.6, -0.15, -0.12, 1.85, 'coal', (1.4, 0, 2.2), 6)
    export('schale%d' % z)

# ------------------------------------------------ Zahnrad, Teilkreis 1 m, Achse z, 16 Zähne
def zahnrad():
    clear(); n = 16; V = []; F = []; h = 0.07
    prof = [];
    for i in range(n):
        for u, r in ((0.2, 0.92), (0.34, 1.08), (0.66, 1.08), (0.8, 0.92)): a = 2 * pi * (i + u) / n; prof.append((cos(a) * r, sin(a) * r))
    N = len(prof); inn = [(cos(math.atan2(y, x)) * 0.76, sin(math.atan2(y, x)) * 0.76) for x, y in prof]
    for q, z in ((prof, h), (inn, h), (prof, -h), (inn, -h)): V += [(x, y, z) for x, y in q]
    for i in range(N):
        j = (i + 1) % N; F += [(i, j, N + j, N + i), (2 * N + i, 3 * N + i, 3 * N + j, 2 * N + j), (i, 2 * N + i, 2 * N + j, j), (N + i, N + j, 3 * N + j, 3 * N + i)]
    mesh(V, F, 'gold'); 
    for i in range(5): a = i * 2 * pi / 5; cube(0.66, 0.11, 0.08, cos(a) * 0.45, sin(a) * 0.45, 0, 'gold', (0, 0, a), 0)
    lathe([(0.2, -0.13), (0.22, -0.1), (0.22, 0.1), (0.2, 0.13), (0.09, 0.13), (0.02, 0.18)], 8, 'iron'); export('zahnrad')

# ------------------------------------------------ Fernrohr, zeigt nach -y und 28° nach oben
def teleskop():
    clear(); w = math.radians(28); c = (0, 0, 1.62)
    def ax(t, dz=0): return (0, -cos(w) * t + sin(w) * dz, c[2] + sin(w) * t + cos(w) * dz)
    rot = (pi / 2 - w, 0, 0)  # lokale z-Achse zeigt nach -y und nach oben
    lathe([(0.03, -1.32), (0.09, -1.31), (0.1, -1.24), (0.075, -1.2), (0.075, -1.0), (0.1, -0.98), (0.1, -0.92), (0.115, -0.9), (0.115, -0.2), (0.15, -0.18), (0.15, -0.1)], 14, 'gold', 0, 0, c[2], rot)
    lathe([(0.15, -0.12), (0.155, 0.8), (0.19, 0.83), (0.19, 0.92)], 14, 'leder', 0, 0, c[2], rot); lathe([(0.18, 0.9), (0.185, 1.65), (0.225, 1.68), (0.225, 1.8), (0.19, 1.8), (0.18, 1.6), (0.02, 1.58)], 14, 'gold', 0, 0, c[2], rot); lathe([(0.17, 1.62), (0.02, 1.66)], 12, 'rune', 0, 0, c[2], rot)
    for t in (0.1, 0.5): torus(0.163, 0.02, *ax(t), m='gold', rot=rot, N=14, n=4)
    rohr([ax(-0.9, 0.16), ax(-0.1, 0.22)], 0.028, 'gold', 7); 
    for s in (-1, 1): cube(0.05, 0.16, 0.62, s * 0.22, 0, 1.42, 'wood_dark', bev=0.015); cyl(0.075, 0.05, s * 0.26, 0, 1.62, 'gold', (0, pi / 2, 0), 10)
    cube(0.5, 0.2, 0.08, z=1.12, m='wood_dark'); lathe([(0.11, 0.62), (0.15, 0.68), (0.09, 0.8), (0.09, 0.98), (0.17, 1.04), (0.17, 1.1)], 10, 'wood'); cyl(0.22, 0.05, z=1.08, m='gold', n=16)
    torus(0.3, 0.022, 0.33, 0.1, 1.3, 'gold', (0, pi / 2, 0), 16, 4); 
    for i in range(3): a = pi / 2 + i * 2 * pi / 3; rohr([(cos(a) * 0.08, sin(a) * 0.08, 0.86), (cos(a) * 0.72, sin(a) * 0.72, 0.04)], 0.05, 'wood', 6); ball(0.065, cos(a) * 0.72, sin(a) * 0.72, 0.05, 'iron', 8, 5); rohr([(cos(a) * 0.08, sin(a) * 0.08, 0.35), (cos(a) * 0.48, sin(a) * 0.48, 0.35)], 0.022, 'iron', 5)
    export('teleskop')

# ------------------------------------------------ Armillarsphäre
def armillar():
    clear(); z = 1.5
    lathe([(0.42, 0), (0.42, 0.07), (0.3, 0.12), (0.12, 0.2), (0.07, 0.36), (0.13, 0.46), (0.07, 0.56), (0.055, 0.72), (0.1, 0.78), (0.05, 0.84)], 12, 'wood'); torus(0.42, 0.02, z=0.07, m='gold', N=16, n=4)
    for rot in ((0, 0, 0), (0.41, 0, 0), (pi / 2, 0, 0.3), (pi / 2, 0, 0.3 + pi / 2)): torus(0.66, 0.02, z=z, m='gold', rot=rot, N=28, n=4)
    t = torus(0.6, 0.05, z=z, m='gold', rot=(0.41, 0.25, 0), N=28, n=4); t.scale = (1, 1, 0.35); torus(0.42, 0.014, z=z, m='iron', rot=(0.9, 0.4, 0), N=20, n=4)
    rohr([(0, -0.3, z - 0.72), (0, 0.3, z + 0.72)], 0.016, 'iron', 5); ball(0.13, 0, 0, z, 'gold', 12, 8); ball(0.05, 0.36, 0.16, z + 0.12, 'rune', 8, 5); ball(0.035, -0.2, -0.33, z + 0.2, 'kupfer', 8, 5); ball(0.05, 0, 0.32, z + 0.76, 'gold', 8, 5); export('armillar')

# ------------------------------------------------ Bücherregal 1,96 × 3,3 × 0,42
def regal():
    clear(); W = 1.96; H = 3.05; D = 0.42; r = random.Random(5)
    cube(W, 0.03, H - 0.1, y=0.18, z=H / 2, m='wood_dark', bev=0); cube(W + 0.06, D + 0.05, 0.16, z=0.08, m='wood_dark')
    for x in (-W / 2 + 0.05, 0, W / 2 - 0.05): cube(0.09, D, H, x, 0, H / 2 + 0.05, 'wood', bev=0.015)
    cube(W + 0.14, D + 0.12, 0.1, z=H + 0.06, m='wood'); cube(W + 0.04, D + 0.02, 0.08, z=H - 0.03, m='wood_dark')
    A = [(-0.98, 0), (0.98, 0), (0.98, 0.05), (0.6, 0.12), (0.25, 0.3), (0, 0.36), (-0.25, 0.3), (-0.6, 0.12), (-0.98, 0.05)]; n = len(A)
    mesh([(x, -0.16, H + 0.1 + z) for x, z in A] + [(x, -0.08, H + 0.1 + z) for x, z in A], [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)], 'wood'); torus(0.1, 0.022, 0, -0.18, H + 0.26, 'gold', (pi / 2, 0, 0), 12, 4)
    zs = [0.18, 0.72, 1.2, 1.66, 2.1, 2.53]
    for zi, z in enumerate(zs):
        for sx in (-1, 1):
            cube(W / 2 - 0.09, D - 0.04, 0.04, sx * W / 4, 0, z, 'wood', bev=0); hh = (zs[zi + 1] if zi < 5 else H - 0.06) - z - 0.06; x = sx * W / 4 - (W / 4 - 0.075); e = sx * W / 4 + (W / 4 - 0.075)
            if (zi, sx) == (2, 1): ball(0.15, x + 0.24, -0.02, z + 0.22, 'buch3', 10, 6); torus(0.17, 0.012, x + 0.24, -0.02, z + 0.22, 'gold', (pi / 2, 0.4, 0), 14, 4); cyl(0.09, 0.05, x + 0.24, -0.02, z + 0.045, 'gold'); x += 0.48
            if (zi, sx) == (4, -1):
                for k in range(5): cyl(0.045, 0.34, x + 0.08 + (k % 3) * 0.1 + (0.05 if k > 2 else 0), 0, z + 0.065 + (0.085 if k > 2 else 0), 'papier', (pi / 2, 0, 0), 7)
                x += 0.36
            if (zi, sx) == (1, -1):
                for k in range(3): cube(0.34 - 0.04 * k, 0.27, 0.07, x + 0.2, 0, z + 0.055 + 0.07 * k, 'buch%d' % (k + 2), (0, 0, 0.1 * k - 0.1), 0)
                x += 0.42
            stop = e - (0.22 if r.random() < 0.4 else 0)
            while x < stop - 0.03:
                b = 0.045 + 0.05 * r.random(); h = hh * (0.62 + 0.33 * r.random())
                if x + b > e: break
                d = 0.24 + 0.05 * r.random(); y0 = -0.16 + 0.03 * r.random(); buch(b - 0.004, d, h, x + b / 2, y0 + d / 2, z + 0.02 + h / 2, 'buch%d' % r.choice((1, 1, 2, 2, 3, 4, 5, 5, 6)))
                if b > 0.06: mesh([(-b / 2 + 0.004, 0, 0), (b / 2 - 0.004, 0, 0), (b / 2 - 0.004, 0, 0.025), (-b / 2 + 0.004, 0, 0.025)], [(0, 1, 2, 3)], 'gold', (x + b / 2, y0 - 0.002, z + 0.02 + h * 0.78))
                x += b
            if stop < e and x + 0.12 < e: cube(0.045, 0.25, hh * 0.8, x + 0.07, 0, z + hh * 0.4 + 0.02, 'buch1', (0, -0.22, 0), 0)
    export('regal')

# ------------------------------------------------ Zehneckiger Zahlenbrunnen: Ziffern 0 bis 9 auf den Seiten
def brunnen():
    clear(); n = 10; Ri = 1.5; Ro = 1.82; f = cos(pi / n)
    lathe([(2.12, 0), (2.12, 0.12), (2.0, 0.16)], n, 'stone_dark', a0=pi / n)
    for i in range(n):  # Wandplatten mit Fugen
        a = -pi / 2 + i * 2 * pi / n; t = 2 * Ro * math.tan(pi / n) * f; cube(t - 0.02, 0.26, 0.5, cos(a) * (Ro * f - 0.13), sin(a) * (Ro * f - 0.13), 0.38, 'stone' if i % 2 else 'stone2', (0, 0, a + pi / 2), 0.03)
        cube(t * 1.03, 0.4, 0.12, cos(a) * (Ro * f - 0.13), sin(a) * (Ro * f - 0.13), 0.68, 'stone', (0, 0, a + pi / 2), 0.035); text(str(i), 0.42, cos(a) * (Ro * f + 0.004), sin(a) * (Ro * f + 0.004), 0.375, rot=(pi / 2, 0, a + pi / 2), tief=0.012)
    lathe([(1.5, 0.1), (0.02, 0.12)], n, 'grund', a0=pi / n)
    lathe([(0.42, 0.1), (0.42, 0.3), (0.3, 0.4), (0.2, 0.62), (0.17, 1.0), (0.24, 1.2), (0.3, 1.26), (0.66, 1.42), (0.86, 1.6), (0.9, 1.7), (0.8, 1.7), (0.72, 1.6), (0.02, 1.5)], n, 'stone', a0=pi / n)
    lathe([(0.2, 1.5), (0.14, 1.7), (0.18, 1.86), (0.1, 1.94), (0.03, 1.96)], n, 'stone2')
    cyl(0.03, 0.95, z=2.35, m='iron', n=6)
    for i in range(5): lathe([(0.05, -0.07), (0.19 - i * 0.022, 0), (0.05, 0.07)], 12, 'gold' if i % 2 == 0 else 'kupfer', 0, 0, 2.06 + i * 0.145)
    ball(0.09, 0, 0, 2.86, 'gold', 10, 6)
    for i in range(5): a = -pi / 2 + (i + 0.5) * 2 * pi / 5; cube(0.12, 0.2, 0.07, cos(a) * 0.9, sin(a) * 0.9, 1.68, 'iron', (0, 0, a - pi / 2), 0.02)
    export('brunnen')

# ------------------------------------------------ Steinerner Rechenrahmen: 4 Hunderter, 7 Zehner, 3 Einer hochgeschoben
def abakus():
    clear(); W = 2.5
    cube(W + 0.7, 0.86, 0.2, z=0.1, m='stone_dark', bev=0.04); cube(W + 0.4, 0.6, 0.42, z=0.41, m='stone', bev=0.05)
    for s in (-1, 1): cube(0.3, 0.36, 1.86, s * (W / 2 - 0.05), 0, 1.5, 'stone2', bev=0.05); cube(0.42, 0.46, 0.14, s * (W / 2 - 0.05), 0, 2.4, 'stone', bev=0.04); ball(0.13, s * (W / 2 - 0.05), 0, 2.86, 'stone', 8, 5)
    cube(W + 0.5, 0.42, 0.24, z=2.58, m='stone', bev=0.05)
    for x, d, t in ((-0.7, 4, '100'), (0, 7, '10'), (0.7, 3, '1')):
        cyl(0.028, 1.9, x, 0, 1.54, 'iron', n=6); text(t, 0.3, x, -0.302, 0.41, tief=0.012)
        for k in range(9): up = k < d; z = (2.36 - k * 0.118) if up else (0.7 + (8 - k) * 0.118); lathe([(0.05, -0.055), (0.17, -0.018), (0.17, 0.018), (0.05, 0.055)], 9, 'gold' if up else 'buch1', x, 0, z, (0, 0, k * 0.7))
    export('abakus')

# ------------------------------------------------ Kronleuchter: Radreif mit acht Kerzen, Ursprung an der Decke
def kronleuchter():
    clear(); z = -2.6; torus(1.0, 0.055, z=z, m='wood', N=24, n=6); torus(1.07, 0.022, z=z, m='iron', N=24, n=4); torus(0.42, 0.03, z=z + 0.1, m='iron', N=14, n=4)
    for i in range(4): a = i * pi / 2 + pi / 8; rohr([(cos(a), sin(a), z), (cos(a) * 0.42, sin(a) * 0.42, z + 0.1), (0, 0, z + 0.9)], 0.02, 'iron', 5)
    for i in range(8):
        a = i * pi / 4 + pi / 8; x = cos(a) * 1.0; y = sin(a) * 1.0; lathe([(0.03, 0.02), (0.1, 0.09), (0.11, 0.12), (0.03, 0.1)], 8, 'iron', x, y, z); h = 0.16 + 0.07 * R.random(); cyl(0.045, h, x, y, z + 0.1 + h / 2, 'wax', n=7, r2=0.038); cyl(0.02, 0.15, x, y, z + 0.18 + h, 'flame', n=5)
    ball(0.09, 0, 0, z + 0.92, 'iron', 8, 5); lathe([(0.02, -0.16), (0.09, -0.06), (0.05, 0.06), (0.02, 0.1)], 8, 'gold', 0, 0, z + 0.1); n = 9
    for k in range(n): torus(0.055, 0.014, z=z + 1.03 + k * (1.6 / n), m='iron', rot=(pi / 2, 0, (k % 2) * pi / 2), N=6, n=3).scale.y = 1.7
    export('kronleuchter')

# ------------------------------------------------ Alchemietisch mit Destillierblase, Ofen und Mörser (Kolben kommen aus dem Spiel)
def labor():
    clear(); W = 2.3
    for i in range(3): cube(W, 0.29, 0.07, 0, -0.3 + i * 0.3, 0.86, 'wood' if i % 2 else 'wood2', bev=0.015)
    for sx in (-1, 1):
        for sy in (-1, 1): lathe([(0.05, 0), (0.07, 0.06), (0.045, 0.14), (0.075, 0.42), (0.05, 0.6), (0.07, 0.68), (0.07, 0.83)], 8, 'wood_dark', sx * (W / 2 - 0.12), sy * 0.33, 0)
        cube(0.05, 0.6, 0.08, sx * (W / 2 - 0.12), 0, 0.2, 'wood_dark')
    cube(W - 0.24, 0.05, 0.12, 0, -0.38, 0.77, 'wood_dark'); cube(W - 0.3, 0.6, 0.04, 0, 0, 0.24, 'wood')
    x = -0.72; lathe([(0.24, 0.9), (0.25, 1.1), (0.2, 1.14)], 8, 'stone_dark', x, 0.05, 0); cube(0.16, 0.06, 0.12, x, -0.18, 1.0, 'grund', bev=0)
    lathe([(0.12, 1.14), (0.2, 1.2), (0.23, 1.32), (0.17, 1.46), (0.08, 1.54), (0.08, 1.62), (0.13, 1.66), (0.15, 1.74), (0.09, 1.84), (0.03, 1.86)], 12, 'kupfer', x, 0.05, 0); torus(0.085, 0.018, x, 0.05, 1.56, 'gold', N=10, n=4)
    rohr([(x + 0.1, 0.05, 1.76), (x + 0.32, 0.03, 1.74), (x + 0.52, 0.0, 1.55), (x + 0.62, -0.02, 1.3)], 0.024, 'kupfer', 6)
    cube(0.9, 0.05, 0.05, 0.6, 0.28, 1.42, 'wood_dark', bev=0.01); [cube(0.05, 0.05, 0.56, 0.6 + s * 0.42, 0.28, 1.17, 'wood_dark', bev=0.01) for s in (-1, 1)]
    lathe([(0.07, 0.9), (0.06, 0.93), (0.11, 0.98), (0.13, 1.06), (0.1, 1.06), (0.08, 0.98), (0.02, 0.97)], 8, 'stone', 1.0, -0.22, 0); cyl(0.02, 0.2, 1.05, -0.22, 1.08, 'stone2', (0, 0.6, 0), 6, r2=0.03)
    cube(0.3, 0.22, 0.05, 0.1, -0.26, 0.92, 'buch2', (0, 0, 0.3), 0); cube(0.27, 0.2, 0.045, 0.1, -0.26, 0.965, 'buch6', (0, 0, 0.1), 0)
    for i in range(4): cyl(0.035, 0.42, -0.3 + i * 0.08, 0.05, 0.3 + 0.0, 'papier', (pi / 2, 0, 0.05 * i), 6)
    lathe([(0.12, 0.26), (0.16, 0.34), (0.13, 0.5), (0.07, 0.54), (0.08, 0.58)], 8, 'stone2', 0.55, 0, 0); export('labor')

# ------------------------------------------------ Färberbottich
def bottich():
    clear(); n = 14
    for i in range(n): a = i * 2 * pi / n; cube(0.262, 0.05, 0.72 + 0.03 * (i % 3), cos(a) * 0.56, sin(a) * 0.56, 0.4, ('wood', 'wood2')[i % 2], (0.07, 0, a + pi / 2), 0.012)
    torus(0.575, 0.022, z=0.2, m='iron', N=18, n=4).scale.z = 1.6; torus(0.605, 0.022, z=0.62, m='iron', N=18, n=4).scale.z = 1.6; cyl(0.5, 0.06, z=0.12, m='wood_dark', n=14); rohr([(0.12, 0.1, 0.3), (0.52, 0.34, 1.32)], 0.025, 'wood', 6); export('bottich')

# ------------------------------------------------ Kräuterbeet 2,4 × 1,1 mit Leuchtpilzen
def beet():
    clear(); r = random.Random(11); L = 2.4; B = 1.1
    for s in (-1, 1):
        x = -L / 2
        while x < L / 2 - 0.05: l = min(0.42 + 0.2 * r.random(), L / 2 - x); l = L / 2 - x if L / 2 - x - l < 0.2 else l; cube(l - 0.02, 0.2, 0.34 + 0.05 * r.random(), x + l / 2, s * (B / 2 - 0.1), 0.17, r.choice(('stone', 'stone2')), (0, 0, 0.03 * (r.random() - 0.5)), 0.035); x += l
        cube(0.2, B - 0.42, 0.36, s * (L / 2 - 0.1), 0, 0.18, 'stone2', bev=0.035)
    V = [(-1.02 + 2.04 * i / 6, -0.37 + 0.74 * j / 2, 0.22 + 0.1 * (j == 1) + 0.04 * r.random()) for j in range(3) for i in range(7)]; mesh(V, [(j * 7 + i, j * 7 + i + 1, j * 7 + i + 8, j * 7 + i + 7) for j in range(2) for i in range(6)], 'earth')
    for k, (x, y, s, m) in enumerate(((-0.8, 0.1, 1.1, 'blatt'), (-0.35, -0.14, 0.85, 'blatt2'), (0.1, 0.14, 1.2, 'blatt3'), (0.55, -0.1, 0.9, 'blatt'), (0.88, 0.14, 0.8, 'blatt2'))):  # Rosetten aus geknickten Blättern
        for ring, (nn, l, h) in enumerate(((7, 0.3, 0.12), (5, 0.24, 0.24), (3, 0.13, 0.3))):
            for i in range(nn): a = i * 2 * pi / nn + ring * 0.5 + k; c, d = cos(a), sin(a); P = [(0, 0, 0.0), (l * 0.6, l * 0.27, h), (l, 0, h * 0.75), (l * 0.6, -l * 0.27, h)]; mesh([(x + (c * p - d * q) * s, y + (d * p + c * q) * s, 0.28 + z * s) for p, q, z in P], [(0, 2, 1), (0, 3, 2), (0, 1, 2), (0, 2, 3)], m)
    for x in (-0.55, 0.3): 
        for i in range(6): a = r.random() * 6.3; q = 0.1 * r.random(); xx = x + cos(a) * q; yy = 0.2 + sin(a) * q; h = 0.35 + 0.2 * r.random(); rohr([(xx, yy, 0.25), (xx + 0.05 * cos(a), yy + 0.05 * sin(a), 0.25 + h)], 0.008, 'blatt3', 3); lathe([(0.012, 0), (0.028, 0.05), (0.008, 0.15)], 4, 'lila', xx + 0.05 * cos(a), yy + 0.05 * sin(a), 0.22 + h)
    for x, y, h in ((-0.12, -0.24, 0.16), (-0.03, -0.27, 0.1), (0.8, -0.25, 0.2), (0.9, -0.2, 0.12), (0.72, -0.28, 0.1), (-1.0, -0.22, 0.13)): cyl(0.018, h, x, y, 0.24 + h / 2, 'papier', n=5, r2=0.013); lathe([(0.055 + h * 0.1, 0), (0.045 + h * 0.1, 0.03), (0.02, 0.06 + h * 0.1), (0.004, 0.065 + h * 0.1)], 7, 'rune', x, y, 0.23 + h)
    export('beet')

schale(1); schale(0); zahnrad(); teleskop(); armillar(); regal(); brunnen(); abakus(); kronleuchter(); labor(); bottich(); beet()
