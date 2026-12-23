"""Modelle für Vorburg und Umgebung von Crypto-Castle 3D.

Aufruf: /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python blender/vorburg.py [-- name …]
Erzeugt assets/blender/vorburg_<name>.glb. Blender (x, y, z) wird in three.js zu (x, z, -y): Vorderseite hier = -Y, dort +z.
Die Materialnamen (stone, wood, iron, gold …) ordnet src/engine.js den Oberflächen der Burg zu, 'flame' wird zu echtem Feuer.
"""
import bpy, bmesh, math, os, random, sys
from mathutils import Vector, Matrix
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'blender')
PI, TAU = math.pi, math.tau
COL = {'wood': 0xb8683a, 'wood2': 0xa45a31, 'wood_dark': 0x7a4426, 'iron': 0x4a4d55, 'gold': 0xe0a93a, 'stone': 0x9a9da3, 'stone2': 0x84878e, 'stone_dark': 0x5d6066, 'roof_dark': 0x7d3d2a,
       'coal': 0x1c1512, 'rune': 0x7fe3ff, 'flame': 0xffb347, 'cloth': 0x8a2a24, 'hay': 0xc9a24e, 'wax': 0xf1e6cc, 'leder': 0x6b3f22, 'leder_d': 0x3d2414, 'glut': 0xff6a1e, 'papier': 0xd8c79c, 'keyhole': 0x101010}
_m = {}
def mat(n):
    if n in _m: return _m[n]
    h = COL[n]; m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; f = lambda v: v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
    b.inputs['Base Color'].default_value = (*[f(((h >> s) & 255) / 255) for s in (16, 8, 0)], 1); _m[n] = m; return m
def clear():
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
    for b in list(bpy.data.meshes): bpy.data.meshes.remove(b)
def done(o, m=None, bev=0, seg=1):
    if m: o.data.materials.clear(); o.data.materials.append(mat(m))
    if bev: x = o.modifiers.new('b', 'BEVEL'); x.width = bev; x.segments = seg; x.limit_method = 'ANGLE'; x.angle_limit = math.radians(35)
    return o
def obj(name, verts, faces, m, bev=0, seg=1):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], faces); me.update(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); return done(o, m, bev, seg)
def cube(sx, sy, sz, x=0, y=0, z=0, m='wood', rot=(0, 0, 0), bev=.02, top=1.0, seg=1):
    a, b, c = sx / 2, sy / 2, sz / 2; V = [(-a, -b, -c), (a, -b, -c), (a, b, -c), (-a, b, -c), (-a * top, -b * top, c), (a * top, -b * top, c), (a * top, b * top, c), (-a * top, b * top, c)]
    o = obj('q', V, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)], m, min(bev, sx / 3, sy / 3, sz / 3) if bev else 0, seg); o.location = (x, y, z); o.rotation_euler = rot; return o
def lathe(prof, n, m, x=0, y=0, z=0, rot=(0, 0, 0), a0=0, bev=0):  # Profil [(r, z)] von unten nach oben
    V = []; F = []; k = len(prof)
    for i in range(n):
        a = a0 + i / n * TAU; V += [(math.cos(a) * r, math.sin(a) * r, h) for r, h in prof]
    for i in range(n):
        j = (i + 1) % n
        for q in range(k - 1): F.append((i * k + q, j * k + q, j * k + q + 1, i * k + q + 1))
    if prof[0][0] > .001: F.append(tuple(i * k for i in reversed(range(n))))
    if prof[-1][0] > .001: F.append(tuple(i * k + k - 1 for i in range(n)))
    o = obj('l', V, F, m, bev); o.location = (x, y, z); o.rotation_euler = rot; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
def rod(a, b, r, m='iron', n=6, r2=None):
    a, b = Vector(a), Vector(b); d = b - a; o = lathe([(r, 0), (r2 or r, d.length)], n, m); o.location = a; o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); return o
def pipe(pts, r, m='iron', n=6):  # Rohr entlang eines Linienzugs, r Zahl oder Liste
    pts = [Vector(p) for p in pts]; V = []; F = []; u0 = None
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); u = (u0 - d * u0.dot(d)).normalized() if u0 else d.orthogonal().normalized(); u0 = u; v = d.cross(u); R = r[i] if isinstance(r, (list, tuple)) else r
        V += [p + (u * math.cos(k / n * TAU) + v * math.sin(k / n * TAU)) * R for k in range(n)]
    for i in range(len(pts) - 1):
        for k in range(n): F.append((i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k))
    F += [tuple(reversed(range(n))), tuple((len(pts) - 1) * n + k for k in range(n))]; return obj('r', V, F, m)
def ring(R, r, x=0, y=0, z=0, m='iron', rot=(0, 0, 0), n=14, k=5):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=n, minor_segments=k, location=(x, y, z), rotation=rot); return done(bpy.context.active_object, m)
def ball(rx, ry, rz, x=0, y=0, z=0, m='stone', rot=(0, 0, 0), sub=3):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=1, location=(x, y, z), rotation=rot); o = bpy.context.active_object; o.scale = (rx, ry, rz); return done(o, m)
def extr(poly, d, m, z=0, bev=.03, seg=1, y=0):  # Vieleck in der xz-Ebene, Dicke d nach vorn (-y)
    n = len(poly); V = [(p[0], y, p[1] + z) for p in poly] + [(p[0], y - d, p[1] + z) for p in poly]; return obj('e', V, [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], m, bev, seg)
def melt(obs, vox, tris, m, smooth=6):  # Teile zu einer gemeißelten Form verschmelzen
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o = bpy.context.active_object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = vox; s = o.modifiers.new('s', 'SMOOTH'); s.iterations = smooth; s.factor = .5; bpy.ops.object.convert(target='MESH'); o = bpy.context.active_object
    n = sum(len(p.vertices) - 2 for p in o.data.polygons); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, tris / n); bpy.ops.object.convert(target='MESH'); return done(bpy.context.active_object, m)
def export(name):
    for o in bpy.context.scene.objects:
        if o.type == 'MESH':
            for p in o.data.polygons: p.use_smooth = False
    f = os.path.join(OUT, 'vorburg_' + name + '.glb'); bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', use_selection=True, export_apply=True, export_yup=True)
    dg = bpy.context.evaluated_depsgraph_get(); t = 0
    for o in bpy.context.scene.objects:
        e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); t += len(me.loop_triangles); e.to_mesh_clear()
    print('MODELL', name, t, 'Dreiecke')

# ---------------------------------------------------------------- Steineule auf Sockel (Höhe 1,35): wacht paarweise am Tor zum Burghof
def eule():
    clear(); P = []
    P.append(ball(.30, .27, .44, z=.66)); P.append(ball(.25, .24, .22, y=-.03, z=1.08)); P.append(ball(.21, .10, .30, y=-.20, z=.66))  # Rumpf, Kopf, Brust
    for s in (-1, 1):
        P.append(ball(.10, .24, .40, x=s * .28, y=.03, z=.64, rot=(.12, s * -.10, s * .12)))  # Flügel
        P.append(ball(.07, .05, .20, x=s * .19, y=.0, z=1.27, rot=(.1, s * .5, 0)))  # Federohren
        P.append(ball(.135, .05, .135, x=s * .105, y=-.225, z=1.09, rot=(0, 0, s * -.35)))  # Gesichtsschleier
        P.append(ball(.09, .13, .075, x=s * .13, y=-.17, z=.24))
    P.append(ball(.10, .16, .20, y=.22, z=.30, rot=(-.5, 0, 0)))  # Stoß
    melt(P, .028, 1300, 'stone')
    for s in (-1, 1):
        lathe([(.075, 0), (.075, .02), (.05, .045)], 10, 'gold', x=s * .105, y=-.262, z=1.095, rot=(PI / 2, 0, s * -.3)); lathe([(.034, 0), (.03, .02), (0, .03)], 8, 'keyhole', x=s * .098, y=-.302, z=1.095, rot=(PI / 2, 0, s * -.3))
        for k in range(3): cube(.035, .1, .05, x=s * (.13 + (k - 1) * .05), y=-.29, z=.225, m='stone_dark', bev=.012, rot=(.3, 0, 0))
        for k in range(4): extr([(-.055, .10), (.055, .10), (.045, -.06), (0, -.13), (-.045, -.06)], .03, 'stone2', bev=.008).matrix_world = Matrix.Translation((s * (.345 - k * .008), -.10 + k * .055, .86 - k * .13)) @ Matrix.Rotation(s * 1.15, 4, 'Z') @ Matrix.Rotation(.12, 4, 'X')
    obj('schnabel', [(-.04, -.25, 1.07), (.04, -.25, 1.07), (0, -.25, 1.11), (0, -.36, 1.03), (0, -.28, .97)], [(0, 1, 2), (2, 1, 3), (0, 2, 3), (1, 4, 3), (0, 3, 4), (0, 4, 1)], 'gold')
    for r in range(4):  # Brustfedern
        for i in range(4 - r % 2):
            x = (i - (3 - r % 2) / 2) * .095; extr([(-.044, .05), (.044, .05), (.036, -.03), (0, -.065), (-.036, -.03)], .022, 'stone2', bev=.006).matrix_world = Matrix.Translation((x, -.275 - .02 * math.cos(x * 9) + abs(x) * .22 + r * .004, .86 - r * .10)) @ Matrix.Rotation(-x * 1.6, 4, 'Z') @ Matrix.Rotation(-.18 + r * .1, 4, 'X')
    cube(.74, .66, .14, z=.07, m='stone_dark', bev=.03); lathe([(.30, .13), (.27, .20), (.29, .24)], 12, 'stone2')
    export('eule')

# ---------------------------------------------------------------- Unmögliches Dreieck als Relief (Breite rund 1,9, Mitte im Ursprung, 0,22 tief)
def tribar():
    clear(); n = 3.0; e1, e2 = Vector((1, 0)), Vector((.5, math.sqrt(3) / 2)); c = (e1 + e2) * n / 3; s = 1.9 / (n + 5)
    P = [(-2, -1), (-1, -2), (n + 3, -2), (0, n + 1), (0, n), (n + 1, -1)]; rot = lambda q: (n - q[0] - q[1], q[0])
    for k, m in enumerate(('stone', 'stone_dark', 'stone2')):
        pts = [(e1 * i + e2 * j - c) * s for i, j in P]; a = sum(p.x * q.y - q.x * p.y for p, q in zip(pts, pts[1:] + pts[:1])); extr(pts if a > 0 else pts[::-1], .18 + .02 * k, m, bev=.022, seg=2); P = [rot(q) for q in P]
    export('tribar')

# ---------------------------------------------------------------- Mondsichel mit drei Sternen (Höhe rund 1,7, Mitte im Ursprung)
def mond():
    clear(); N = 26; V = []; F = []; R = .82
    for i in range(N + 1):
        t = i / N; a = -2.12 + 4.24 * t + PI; w = .40 * math.sin(PI * t) ** .75 + .004; d = .17 * math.sin(PI * t) ** .6 + .004; o = Vector((math.cos(a), 0, math.sin(a))); q = o * R
        V += [q, q - o * w * .35 + Vector((0, -d, 0)), q - o * w * .72 + Vector((0, -d * .8, 0)), q - o * w, q - o * w * .5 + Vector((0, .02, 0))]
    for i in range(N):
        for k in range(5): F.append((i * 5 + k, i * 5 + (k + 1) % 5, i * 5 + 5 + (k + 1) % 5, i * 5 + 5 + k))
    F += [(4, 3, 2, 1, 0), tuple(N * 5 + k for k in range(5))]; obj('sichel', V, F, 'stone')
    for x, z, r in ((.12, .30, .20), (.42, -.08, .13), (.02, -.36, .10)):
        p = [((math.cos(PI / 2 + i * PI / 5)) * (r if i % 2 == 0 else r * .45), math.sin(PI / 2 + i * PI / 5) * (r if i % 2 == 0 else r * .45)) for i in range(10)]
        obj('stern', [(q[0] + x, .0, q[1] + z) for q in p] + [(x, -.09, z), (x, .02, z)], [(i, (i + 1) % 10, 10) for i in range(10)] + [((i + 1) % 10, i, 11) for i in range(10)], 'gold')
    export('mond')

# ---------------------------------------------------------------- Wappen über dem Burgtor: Schild mit Krone und zwei gekreuzten Schlüsseln (Höhe rund 1,7)
def wappen():
    clear(); S = lambda k: [(math.copysign(min(abs(x), 9), x) * k, z * k) for x, z in [(-.58, .62), (-.30, .56), (0, .62), (.30, .56), (.58, .62), (.60, .1), (.50, -.28), (.28, -.58), (0, -.78), (-.28, -.58), (-.50, -.28), (-.60, .1)]]
    extr(S(1.12), .14, 'stone', bev=.05, seg=2); extr(S(.93), .06, 'cloth', bev=.015, y=-.13)
    for s in (-1, 1):
        d = Vector((s * .62, 0, .80)).normalized(); a = Vector((0, -.225 - .03 * (s > 0), -.08)) - d * .48; b = a + d * .86; rod(a, b, .034, 'gold', 8); ring(.115, .034, *(b + d * .10), 'gold', rot=(PI / 2, 0, 0), n=12); ring(.052, .012, *(b - d * .03), 'gold', rot=(PI / 2, 0, 0), n=8)
        q = Vector((-d.z, 0, d.x)) * -s
        for t, l in ((.05, .16), (.15, .12)): c = a + d * t + q * l * .5; o = cube(l, .05, .06, *c, 'gold', bev=.008); o.rotation_euler = (0, -math.atan2(q.z, q.x), 0)
    cube(.86, .20, .13, z=.80, y=-.09, m='gold', bev=.02)
    for i in range(5):
        x = (i - 2) * .185; h = .24 + .07 * (i % 2 == 0); obj('zacke', [(x - .085, -.17, .86), (x + .085, -.17, .86), (x + .085, -.03, .86), (x - .085, -.03, .86), (x * 1.08, -.11, .86 + h)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (3, 2, 1, 0)], 'gold'); ball(.036, .036, .036, x * 1.08, -.11, .87 + h, 'gold', sub=1)
    for x in (-.28, 0, .28): ball(.05, .03, .04, x, -.20, .80, 'cloth', sub=1)
    export('wappen')

# ---------------------------------------------------------------- Torlaterne auf Fuß (Höhe 0,95), Flamme innen
def laterne():
    clear(); lathe([(.20, 0), (.20, .05), (.10, .10), (.07, .20), (.19, .25), (.21, .28), (.21, .31)], 6, 'iron', bev=.006)
    for i in range(6): a = i / 6 * TAU; rod((math.cos(a) * .185, math.sin(a) * .185, .30), (math.cos(a) * .215, math.sin(a) * .215, .70), .013, 'iron', 4)
    for z, r in ((.43, .195), (.58, .206)): ring(r, .008, z=z, n=6, k=4)
    lathe([(.30, .69), (.30, .72), (.17, .80), (.10, .90), (.05, .93), (.05, .96)], 6, 'iron', bev=.006); ring(.045, .011, z=1.0, rot=(PI / 2, 0, .5), n=8, k=4); lathe([(.05, .31), (.045, .42)], 7, 'wax'); lathe([(.03, .42), (.05, .47), (0, .60)], 6, 'flame'); export('laterne')

# ---------------------------------------------------------------- Amboss auf Eichenklotz, Hammer liegt darauf
def amboss():
    clear(); lathe([(.36, 0), (.33, .10), (.31, .46), (.29, .50)], 11, 'wood', bev=.012); ring(.325, .02, z=.14, n=11, k=4); ring(.312, .02, z=.40, n=11, k=4)
    cube(.34, .26, .10, z=.55, m='iron', bev=.02); cube(.20, .15, .14, z=.66, m='iron', bev=.02, top=.95); cube(.46, .17, .14, x=.03, z=.79, m='iron', bev=.02)
    o = lathe([(.08, 0), (.07, .10), (.045, .22), (.004, .34)], 9, 'iron', x=-.19, z=.80, rot=(0, -PI / 2, 0)); o.scale = (.85, 1, 1); rod((.02, .05, .885), (.34, -.12, .885), .016, 'wood', 6); cube(.07, .15, .07, .02, .05, .90, 'iron', rot=(0, 0, -.49), bev=.012); export('amboss')

# ---------------------------------------------------------------- Esse mit Haube, Kamin, Glut und Blasebalg (Breite 2,0, Tiefe 1,3, Höhe 5; Rückseite bei y = +0,65)
def esse():
    clear(); random.seed(4)
    for j, (h, z) in enumerate(((.30, .15), (.28, .45), (.26, .73))):
        for i in range(4 - j % 2):
            n = 4 - j % 2; w = 2.0 / n
            if j < 2 and .3 < (i + .5) / n < .7: continue
            cube(w - .012, 1.3, h - .012, -1 + w * (i + .5), 0, z, ('stone2', 'stone', 'stone_dark')[(i + j) % 3], bev=.035)
    cube(.98, 1.0, .60, 0, .12, .30, 'coal', bev=0); cube(2.12, 1.42, .11, z=.915, m='stone', bev=.03)
    lathe([(.52, 0), (.50, .10), (.40, .10), (.34, .03)], 10, 'stone_dark', y=-.05, z=.96)
    for i in range(16): a = random.random() * TAU; r = math.sqrt(random.random()) * .33; ball(.07, .06, .05, math.cos(a) * r, -.05 + math.sin(a) * r, 1.03 + .05 * (1 - r * 3), 'glut' if i % 3 else 'coal', sub=1)
    for s in (-1, 1):
        for k in range(4): cube(.30, .34, .27, s * .82, .42, 1.11 + k * .275, ('stone2', 'stone')[(k + (s > 0)) % 2], bev=.03)
    cube(2.0, .5, .22, 0, .40, 2.29, 'wood_dark', bev=.02)
    H = [(-1.02, -.62), (1.02, -.62), (1.02, .65), (-1.02, .65)]; T = [(-.34, .04), (.34, .04), (.34, .64), (-.34, .64)]; M = [((a[0] * .42 + b[0] * .58), (a[1] * .42 + b[1] * .58)) for a, b in zip(H, T)]; V = [(*p, 2.12) for p in H] + [(*p, 2.28) for p in H] + [(*p, 2.95) for p in M] + [(*p, 3.7) for p in T]
    obj('haube', V, [(3, 2, 1, 0)] + [(r * 4 + i, r * 4 + (i + 1) % 4, r * 4 + 4 + (i + 1) % 4, r * 4 + 4 + i) for r in range(3) for i in range(4)] + [(12, 13, 14, 15)], 'stone_dark', .03)
    for k in range(5): cube(.72 - (k % 2) * .03, .62, .33, 0, .34, 3.86 + k * .335, ('stone2', 'stone', 'stone_dark')[k % 3], bev=.03)
    cube(.90, .80, .12, 0, .34, 5.56, 'stone', bev=.03)
    # Blasebalg links daneben
    for z, r in ((.62, 0), (.98, .16)): extr([(-.30, -.10), (-.16, -.34), (.16, -.34), (.30, -.10), (.20, .30), (.06, .52), (-.06, .52), (-.20, .30)], .05, 'wood2', bev=.01).matrix_world = Matrix.Translation((-1.42, 0, z)) @ Matrix.Rotation(-PI / 2 + r, 4, 'X')
    for k in range(4): lathe([(.24 - .02 * k, 0), (.29 - .02 * k, .035), (.24 - .02 * k, .07)], 8, 'leder', x=-1.42, y=.06, z=.66 + k * .075, rot=(.03 * k, 0, 0))
    rod((-1.42, -.5, .66), (-1.02, -.12, .99), .035, 'iron', 6); rod((-1.42, .30, 1.02), (-1.42, .62, 1.16), .025, 'wood_dark'); [cube(.07, .07, .60, -1.42 + s * .22, .1, .30, 'wood_dark', bev=.01) for s in (-1, 1)]
    export('esse')

# ---------------------------------------------------------------- Schleifstein im Bock mit Kurbel und Wasserkasten
def schleifstein():
    clear(); lathe([(.10, -.06), (.36, -.065), (.385, -.045), (.385, .045), (.36, .065), (.10, .06)], 18, 'stone', z=.78, rot=(0, PI / 2, 0))
    for s in (-1, 1):
        for t in (-1, 1): rod((s * .20, t * .44, 0), (s * .16, t * .04, .82), .035, 'wood', 5)
        cube(.07, .72, .08, s * .19, 0, .26, 'wood_dark', bev=.01)
    rod((-.32, 0, .78), (.34, 0, .78), .022); rod((.34, 0, .78), (.36, .02, .56), .018); rod((.35, .02, .56), (.52, .02, .56), .022, 'wood'); cube(.24, .66, .16, z=.36, m='wood2', bev=.012, top=1.15); export('schleifstein')

# ---------------------------------------------------------------- Botenpost: Pfosten mit Dach, zwölf Fächern, Briefkasten und Sitzstange für den Raben (Höhe 2,55)
def botenpost():
    clear(); random.seed(9)
    for s in (-1, 1): cube(.13, .13, 2.15, s * .56, .06, 1.075, 'wood_dark', bev=.02); rod((s * .56, .06, .5), (s * .56, -.42, .03), .035, 'wood_dark', 5); rod((s * .56, .06, .5), (s * .56, .5, .03), .035, 'wood_dark', 5)
    cube(1.06, .05, .92, 0, .20, 1.36, 'wood_dark', bev=.006)
    for i in range(5): cube(.03, .32, .92, -.515 + i * .2575, .05, 1.36, 'wood2', bev=.005)
    for j in range(4): cube(1.06, .32, .03, 0, .05, .91 + j * .30, 'wood', bev=.005)
    for i in range(4):
        for j in range(3):
            if random.random() < .72:
                for k in range(1 + int(random.random() * 2.4)): cube(.17, .23, .014, -.386 + i * .2575, .02 + random.uniform(-.03, .03), .94 + j * .30 + k * .02, 'papier', rot=(.05, 0, random.uniform(-.2, .2)), bev=0); 
                if random.random() < .6: lathe([(.026, 0), (.022, .01)], 7, 'cloth', x=-.386 + i * .2575, y=-.04, z=.953 + j * .30 + .02)
    cube(1.12, .40, .34, 0, .0, .66, 'wood', bev=.02); cube(.46, .02, .045, 0, -.205, .72, 'keyhole', bev=0); cube(.62, .03, .13, 0, -.205, .72, 'iron', bev=.008); cube(.40, .035, .035, 0, -.215, .72, 'keyhole', bev=0)
    for s in (-1, 1):
        o = cube(1.52, .52, .05, 0, s * .21 + .05, 2.13, 'roof_dark', rot=(s * -.62, 0, 0), bev=.01)
        for k in range(6): cube(.235, .56, .035, -.65 + k * .26, s * .215 + .05, 2.165, 'wood_dark' if k % 2 else 'wood2', rot=(s * -.62, 0, 0), bev=.008)
    cube(1.6, .09, .09, 0, .05, 2.33, 'wood_dark', bev=.015); rod((.56, .06, 1.9), (1.02, .06, 2.0), .03, 'wood_dark'); rod((.98, -.34, 2.02), (.98, .46, 2.02), .03, 'wood', 7); rod((1.02, .06, 2.0), (.98, .06, 2.02), .03, 'wood_dark')
    lathe([(.07, 0), (.10, .02), (.115, .09), (.105, .09), (.09, .03)], 9, 'iron', x=.98, y=.40, z=2.04); export('botenpost')

# ---------------------------------------------------------------- Ruderboot (Länge 3,2 entlang X, Wasserlinie bei z = 0)
def boot():
    clear(); N = 12; V = []; F = []; R = [(0, -.22), (.34, -.16), (.50, .06), (.56, .30), (.50, .30), (.44, .08), (.28, -.10), (0, -.14)]
    for i in range(N + 1):
        t = i / N; x = -1.6 + 3.2 * t; b = math.sin(PI * min(1, .13 + t * .87)) ** .55 if t < 1 else .03; up = .18 * (2 * t - 1) ** 2; ring_ = [(x + (.12 * h if i == N else 0), s * w * b, h + up) for s, w, h in [(1, *p) for p in R] + [(-1, *p) for p in reversed(R[1:-1])]]; V += ring_
    k = len(R) * 2 - 2
    for i in range(N):
        for q in range(k): F.append((i * k + q, i * k + (q + 1) % k, (i + 1) * k + (q + 1) % k, (i + 1) * k + q))
    F += [tuple(range(k)), tuple(N * k + q for q in reversed(range(k)))]; obj('rumpf', V, F, 'wood')
    for s in (-1, 1): pipe([(-1.6 + 3.2 * t, s * .565 * (math.sin(PI * min(1, .13 + t * .87)) ** .55 if t < 1 else .03), .31 + .18 * (2 * t - 1) ** 2) for t in [i / 10 for i in range(11)]], .03, 'wood_dark', 5)
    for x in (-.85, .0, .85): cube(.24, .92, .045, x, 0, .17, 'wood2', bev=.01)
    for s in (-1, 1): rod((-.9, s * .22, .24), (1.15, s * .10, .30), .022, 'wood_dark', 5); cube(.42, .13, .025, 1.32, s * .09, .305, 'wood2', bev=.008)
    cube(.34, .26, .20, -1.15, .05, .20, 'leder', bev=.04); ring(.13, .03, .45, .2, .08, 'hay', n=10); ring(.11, .03, .45, .2, .12, 'hay', n=10); export('boot')

# ---------------------------------------------------------------- Sattelbock mit Sattel, Decke und Emils Satteltaschen
def sattel():
    clear(); 
    for x in (-.42, .42):
        for s in (-1, 1): rod((x, s * .34, 0), (x * .9, 0, .92), .035, 'wood', 5)
    cube(1.15, .13, .13, z=.94, m='wood_dark', bev=.02); N = 9
    def bogen(x0, x1, r, z, a, m, t=.03, seg=2):
        V = []; F = []; n = N
        for x in (x0, x1):
            for q in (0, t):
                for i in range(n + 1): w = -a + 2 * a * i / n; V.append((x, math.sin(w) * (r + q), z + math.cos(w) * (r + q)))
        I = lambda s, q, i: (s * 2 + q) * (n + 1) + i
        for i in range(n): F += [(I(0, 1, i), I(0, 1, i + 1), I(1, 1, i + 1), I(1, 1, i)), (I(0, 0, i + 1), I(0, 0, i), I(1, 0, i), I(1, 0, i + 1)), (I(0, 0, i), I(0, 0, i + 1), I(0, 1, i + 1), I(0, 1, i)), (I(1, 1, i), I(1, 1, i + 1), I(1, 0, i + 1), I(1, 0, i))]
        for i in (0, n): F.append((I(0, 0, i), I(0, 1, i), I(1, 1, i), I(1, 0, i)))
        return obj('b', V, F, m, .008)
    bogen(-.45, .40, .27, .76, 1.9, 'cloth', .02); bogen(-.30, .26, .30, .76, 1.55, 'leder', .035)
    pipe([(-.33, -.22, .98), (-.36, -.12, 1.14), (-.38, 0, 1.19), (-.36, .12, 1.14), (-.33, .22, .98)], .04, 'leder_d', 6); pipe([(.25, -.15, 1.03), (.30, 0, 1.20), (.25, .15, 1.03)], .035, 'leder_d', 6)
    for s in (-1, 1):
        cube(.36, .13, .32, -.52, s * .36, .66, 'leder', bev=.04, seg=2); cube(.38, .15, .15, -.52, s * .37, .77, 'leder_d', bev=.03); cube(.05, .03, .07, -.52, s * .455, .70, 'gold', bev=.008); pipe([(0, s * .31, .74), (.02, s * .36, .5), (.02, s * .36, .42)], .012, 'leder_d', 4); ring(.06, .012, .02, s * .36, .36, 'iron', rot=(PI / 2, 0, 0), n=8, k=4)
    cube(.22, .15, .012, -.50, -.40, .86, 'papier', rot=(.5, .1, .3), bev=0); lathe([(.024, 0), (.02, .01)], 7, 'cloth', x=-.50, y=-.41, z=.862, rot=(.5, .1, 0)); export('sattel')

ALL = [eule, tribar, mond, wappen, laterne, amboss, esse, schleifstein, botenpost, boot, sattel]
want = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
for f in ALL:
    if not want or f.__name__ in want: f()
