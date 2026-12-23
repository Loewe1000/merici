"""Eigene Low-Poly-Modelle für Crypto-Castle 3D (Stil angelehnt an KayKit).

Aufruf (im Ordner crypto-castle):
  /Applications/Blender.app/Contents/MacOS/Blender --background --python blender/build_models.py

Erzeugt assets/blender/*.glb. Koordinaten hier in Blender (Z oben); der glTF-Export
dreht nach three.js (Y oben): Blender (x, y, z) -> three.js (x, z, -y).
"""
import bpy, math, os, random

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'blender')
os.makedirs(OUT, exist_ok=True)
random.seed(7)

def lin(h):  # sRGB-Hex -> linear
    c = [(h >> 16) & 255, (h >> 8) & 255, h & 255]
    return tuple(((v / 255) / 12.92) if v / 255 <= 0.04045 else (((v / 255 + 0.055) / 1.055) ** 2.4) for v in c)

_mats = {}
def mat(name, hexcol, emit=0.0, rough=0.85):
    if name in _mats: return _mats[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*lin(hexcol), 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = 0
    if emit:
        b.inputs['Emission Color'].default_value = (*lin(hexcol), 1)
        b.inputs['Emission Strength'].default_value = emit
    _mats[name] = m; return m

WOOD = lambda: mat('wood', 0xb8683a); WOOD2 = lambda: mat('wood2', 0xa45a31); WOODD = lambda: mat('wood_dark', 0x7a4426)
IRON = lambda: mat('iron', 0x4a4d55, rough=0.6); GOLD = lambda: mat('gold', 0xe0a93a, rough=0.5)
STONE = lambda: mat('stone', 0x9a9da3); STONE2 = lambda: mat('stone2', 0x84878e); STONED = lambda: mat('stone_dark', 0x5d6066)
ROOF = lambda: mat('roof', 0xa4533a); WATER = lambda: mat('water', 0x1d4a5e, rough=0.2)
RUNE = lambda: mat('rune', 0x7fe3ff, emit=3.0); FLAME = lambda: mat('flame', 0xffb347, emit=4.0); WAX = lambda: mat('wax', 0xf1e6cc)

def clear():
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
    for b in list(bpy.data.meshes): bpy.data.meshes.remove(b)

def bevel(o, w=0.03, seg=1):
    m = o.modifiers.new('bevel', 'BEVEL'); m.width = w; m.segments = seg; m.limit_method = 'ANGLE'
    return o

def cube(sx, sy, sz, x=0, y=0, z=0, m=None, rot=(0, 0, 0), bev=0.03):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z), rotation=rot)
    o = bpy.context.active_object; o.scale = (sx, sy, sz)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if m: o.data.materials.append(m)
    if bev: bevel(o, min(bev, sx / 3, sy / 3, sz / 3))
    return o

def cyl(r, d, x=0, y=0, z=0, m=None, rot=(0, 0, 0), verts=8, bev=0.0, r2=None):
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=d, location=(x, y, z), rotation=rot)
    else: bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r2, depth=d, location=(x, y, z), rotation=rot)
    o = bpy.context.active_object
    if m: o.data.materials.append(m)
    if bev: bevel(o, bev)
    return o

def torus(R, r, x=0, y=0, z=0, m=None, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=12, minor_segments=5, location=(x, y, z), rotation=rot)
    o = bpy.context.active_object
    if m: o.data.materials.append(m)
    return o

def flat_shade():
    for o in bpy.context.scene.objects:
        if o.type == 'MESH':
            for p in o.data.polygons: p.use_smooth = False

def export(name):
    flat_shade()
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, name + '.glb'), export_format='GLB', use_selection=True, export_apply=True, export_yup=True)
    print('exportiert:', name)

# ---------------------------------------------------------------- Holztür (1 × 1 m, Scharnier bei x = 0)
def door_wood():
    clear(); n = 4; gap = 0.012; w = 1 / n
    for i in range(n):
        cube(w - gap, 0.16, 1.0, x=w * i + w / 2, z=0.5, m=[WOOD(), WOOD2()][i % 2], bev=0.02)
    for zz in (0.16, 0.84):
        cube(0.98, 0.2, 0.07, x=0.5, z=zz, m=IRON(), bev=0.01)
        for xx in (0.1, 0.35, 0.65, 0.9):
            for s in (-1, 1): cyl(0.022, 0.03, x=xx, y=s * 0.105, z=zz, m=IRON(), rot=(math.pi / 2, 0, 0), verts=6)
    cube(0.07, 0.19, 0.86, x=0.04, z=0.5, m=IRON(), bev=0.01)  # Scharnierleiste
    for s in (-1, 1):
        cube(0.12, 0.03, 0.2, x=0.84, y=s * 0.095, z=0.47, m=IRON(), bev=0.01)
        torus(0.055, 0.012, x=0.84, y=s * 0.12, z=0.43, m=IRON(), rot=(math.pi / 2, 0, 0))
    export('door_wood')

# ---------------------------------------------------------------- Eisengitter (1 × 1 m, links bei x = 0)
def gate_iron():
    clear(); n = 7
    for i in range(n + 1):
        x = i / n * 0.96 + 0.02
        cyl(0.022, 1.0, x=x, z=0.5, m=IRON(), verts=6)
        cyl(0.04, 0.08, x=x, z=1.04, m=IRON(), verts=4, r2=0.0)
    for zz in (0.06, 0.5, 0.93):
        cube(1.0, 0.05, 0.035, x=0.5, z=zz, m=IRON(), bev=0.008)
    for i in range(n):  # Zierbögen
        torus(0.045, 0.008, x=(i + 0.5) / n * 0.96 + 0.02, z=0.86, m=IRON(), rot=(math.pi / 2, 0, 0))
    export('gate_iron')

# ---------------------------------------------------------------- Brunnen (Mitte bei 0, Rand r = 1.5) + Deckel
def well():
    clear(); n = 12
    for i in range(n):
        a = i / n * 2 * math.pi
        cube(0.82, 0.42, 0.48, x=math.cos(a) * 1.3, y=math.sin(a) * 1.3, z=0.24, m=[STONE(), STONE2()][i % 2], rot=(0, 0, a + math.pi / 2), bev=0.05)
        b = a + math.pi / n
        cube(0.82, 0.44, 0.46, x=math.cos(b) * 1.3, y=math.sin(b) * 1.3, z=0.71, m=[STONE2(), STONE()][i % 2], rot=(0, 0, b + math.pi / 2), bev=0.05)
    cyl(1.15, 0.05, z=0.35, m=WATER(), verts=12)
    for s in (-1, 1):
        cube(0.2, 0.2, 2.6, x=s * 1.45, z=1.3, m=WOODD(), bev=0.03)
    cube(3.3, 0.18, 0.18, x=0, z=2.45, m=WOODD(), bev=0.03)
    cyl(0.14, 2.7, z=1.9, m=WOOD(), rot=(0, math.pi / 2, 0), verts=8)
    cube(0.06, 0.06, 0.55, x=0.2, z=1.6, m=WOODD(), bev=0)  # Seil
    cube(0.08, 0.5, 0.08, x=1.65, y=0.0, z=1.9, m=WOODD(), bev=0)  # Kurbel
    cube(0.08, 0.08, 0.3, x=1.65, y=0.25, z=1.78, m=WOODD(), bev=0)
    cube(0.25, 0.25, 0.3, x=0.2, z=1.25, m=WOOD(), bev=0.03)  # Eimer
    for s in (-1, 1):
        cube(3.6, 1.55, 0.1, x=0, y=s * 0.62, z=2.95, m=ROOF(), rot=(s * -0.72, 0, 0), bev=0.03)
    export('well')
    clear()
    cyl(1.35, 0.1, z=0, m=IRON(), verts=12)
    for a in (0, math.pi / 2):
        cube(2.6, 0.12, 0.08, z=0.08, m=IRON(), rot=(0, 0, a), bev=0.01)
    torus(1.25, 0.04, z=0.06, m=IRON())
    cube(0.25, 0.12, 0.3, x=0, y=1.37, z=-0.05, m=GOLD(), bev=0.02)  # Vorhängeschloss am Rand (three.js: -z)
    export('well_lid')

# ---------------------------------------------------------------- Lesepult
def lectern():
    clear()
    cube(0.7, 0.55, 0.08, z=0.04, m=WOODD(), bev=0.02)
    cyl(0.12, 1.0, z=0.55, m=WOODD(), verts=6, r2=0.09)
    cube(0.86, 0.64, 0.05, z=1.1, m=WOOD(), rot=(0.5, 0, 0), bev=0.015)
    cube(0.86, 0.05, 0.06, y=-0.3, z=0.96, m=WOODD(), rot=(0.5, 0, 0), bev=0.01)  # Ablageleiste vorn
    export('lectern')

# ---------------------------------------------------------------- Portalbogen der Höhle (Säulen bei ±3.1, Breite 7.2)
def portal():
    clear()
    for s in (-1, 1):
        y = s * 3.1; z = 0
        for i, h in enumerate((1.5, 1.7, 1.6)):
            cube(0.95 + random.uniform(-0.05, 0.05), 0.95 + random.uniform(-0.05, 0.05), h, x=random.uniform(-0.04, 0.04), y=y, z=z + h / 2, m=[STONED(), STONE2()][i % 2], bev=0.06)
            z += h
        cube(1.15, 1.15, 0.3, y=y, z=z + 0.15, m=STONE2(), bev=0.04)
        for k in range(3):
            cube(0.08, 0.02, 0.35, x=0.48, y=y - s * 0.1, z=0.8 + k * 1.5, m=RUNE(), bev=0)
    for i, yy in enumerate((-3.0, -1.5, 0.0, 1.5, 3.0)):
        cube(1.05, 1.48, 0.8 + (0.25 if i == 2 else 0), y=yy, z=5.5 + (0.12 if i == 2 else 0), m=[STONED(), STONE2()][i % 2], bev=0.05)
    cube(0.08, 0.5, 0.3, x=0.53, y=0, z=5.62, m=RUNE(), bev=0)
    export('portal')

# ---------------------------------------------------------------- Altar (Vorderseite -X)
def altar():
    clear()
    cube(2.4, 1.4, 1.0, z=0.5, m=STONE2(), bev=0.06)
    cube(2.7, 1.7, 0.16, z=1.08, m=STONE(), bev=0.04)
    cube(0.1, 1.0, 0.6, x=-1.22, z=0.5, m=STONED(), bev=0.02)
    for x in (-1.0, 1.0):
        for y in (-0.6, 0.6):
            cyl(0.06, 0.25 + random.uniform(0, 0.12), x=x, y=y, z=1.3, m=WAX(), verts=6)
            cyl(0.03, 0.08, x=x, y=y, z=1.5, m=FLAME(), verts=4, r2=0.0)
    cube(0.6, 0.4, 0.04, x=0.4, y=0, z=1.18, m=mat('cloth', 0x8a2a24), bev=0)
    export('altar')

# ---------------------------------------------------------------- Vorhängeschloss
def padlock():
    clear()
    cube(0.26, 0.09, 0.2, z=0, m=GOLD(), bev=0.02)
    torus(0.08, 0.018, z=0.11, m=IRON(), rot=(math.pi / 2, 0, 0))
    cube(0.03, 0.1, 0.06, z=-0.02, m=mat('keyhole', 0x1a1a1a), bev=0)
    export('padlock')

# ---------------------------------------------------------------- Heuwagen (Länge entlang X)
def cart():
    clear(); HAY = mat('hay', 0xc9a24e); HAY2 = mat('hay2', 0xb58d3c)
    cube(2.7, 1.5, 0.12, z=0.85, m=WOOD(), bev=0.02)
    for s in (-1, 1):
        cube(2.7, 0.08, 0.6, y=s * 0.74, z=1.2, m=WOOD2(), bev=0.02)
        for xx in (-1.2, -0.4, 0.4, 1.2): cube(0.09, 0.1, 0.75, x=xx, y=s * 0.76, z=1.2, m=WOODD(), bev=0.01)
        for xx in (-0.85, 0.85):
            cyl(0.5, 0.12, x=xx, y=s * 0.86, z=0.5, m=WOODD(), rot=(math.pi / 2, 0, 0), verts=10)
            cyl(0.12, 0.16, x=xx, y=s * 0.88, z=0.5, m=IRON(), rot=(math.pi / 2, 0, 0), verts=6)
            for k in range(4): cube(0.06, 0.14, 0.9, x=xx, y=s * 0.87, z=0.5, m=WOOD(), rot=(0, k * math.pi / 4, 0), bev=0)
    cube(0.08, 1.5, 0.6, x=-1.33, z=1.2, m=WOOD2(), bev=0.02)
    for s in (-1, 1): cube(1.5, 0.08, 0.08, x=1.95, y=s * 0.45, z=0.72, m=WOODD(), rot=(0, 0.18, 0), bev=0.01)  # Deichsel
    for i in range(7):
        cube(1.0 + random.random() * 0.8, 0.9 + random.random() * 0.5, 0.4 + random.random() * 0.3, x=random.uniform(-0.8, 0.8), y=random.uniform(-0.2, 0.2), z=1.15 + i * 0.09, m=[HAY, HAY2][i % 2], rot=(random.uniform(-0.15, 0.15), random.uniform(-0.15, 0.15), random.uniform(0, 3)), bev=0.08)
    export('cart')

# ---------------------------------------------------------------- Grabsteine (Vorderseite -Y → three.js +z)
def graves():
    clear()
    cube(0.8, 0.5, 0.14, z=0.07, m=STONED(), bev=0.03); cube(0.2, 0.16, 1.25, z=0.75, m=STONE2(), rot=(0.06, 0.04, 0), bev=0.03); cube(0.7, 0.16, 0.2, z=0.95, m=STONE2(), rot=(0.06, 0.04, 0), bev=0.03)
    cube(0.9, 1.7, 0.1, y=-1.0, z=0.03, m=mat('earth', 0x4a3b2a), bev=0.04)
    export('grave_cross')
    clear()
    cube(0.75, 0.18, 0.85, z=0.42, m=STONE(), rot=(-0.08, 0, 0.05), bev=0.04); cyl(0.375, 0.18, z=0.86, m=STONE(), rot=(math.pi / 2 - 0.08, 0, 0.05), verts=12)
    cube(0.9, 0.34, 0.12, z=0.06, m=STONED(), bev=0.03); cube(0.9, 1.7, 0.1, y=-1.0, z=0.03, m=mat('earth', 0x4a3b2a), bev=0.04)
    cube(0.3, 0.02, 0.05, y=-0.1, z=0.6, m=STONED(), rot=(-0.08, 0, 0.05), bev=0); cube(0.4, 0.02, 0.05, y=-0.1, z=0.48, m=STONED(), rot=(-0.08, 0, 0.05), bev=0)
    export('grave_round')

# ---------------------------------------------------------------- Giebeldach (1 × 1 Grundfläche, 1 hoch; First entlang X)
def roof():
    clear(); L = math.hypot(0.5, 1.0); a = math.atan2(1.0, 0.5)
    for s in (-1, 1):
        cube(1.08, L + 0.08, 0.05, y=s * 0.25, z=0.5, m=ROOF(), rot=(s * a, 0, 0), bev=0)
        for i in range(5): cube(1.1, 0.03, 0.03, y=s * (0.08 + i * 0.09), z=0.84 - i * 0.18, m=mat('roof_dark', 0x7d3d2a), rot=(s * a, 0, 0), bev=0)
    for xx in (-0.5, 0.5):
        bpy.ops.mesh.primitive_cone_add(vertices=3, radius1=0.5774, depth=0.04, location=(xx, 0, 0.5), rotation=(math.pi / 2, 0, math.pi / 2))
        o = bpy.context.active_object; o.scale = (1.0, 1.155, 1.0); o.data.materials.append(STONE2())
    cube(1.12, 0.06, 0.06, z=1.0, m=WOODD(), bev=0)
    export('roof_gable')

# ---------------------------------------------------------------- Turmruine (rund, abgebrochen)
def ruin():
    clear(); n = 12; R = 2.6
    for ring in range(8):
        zc = 0.38 + ring * 0.72
        for i in range(n):
            a = (i + 0.5 * (ring % 2)) / n * 2 * math.pi
            top = 3.2 + 2.6 * (0.5 + 0.5 * math.sin(a * 1.0 + 0.6)) + 0.5 * math.sin(a * 3)
            if zc > top: continue
            cube(1.42, 0.6, 0.7, x=math.cos(a) * R, y=math.sin(a) * R, z=zc + random.uniform(-0.02, 0.02), m=[STONE(), STONE2(), STONED()][(i + ring) % 3], rot=(0, 0, a + math.pi / 2 + random.uniform(-0.03, 0.03)), bev=0.06)
    for i in range(9):
        a = random.uniform(0, 6.28); d = random.uniform(2.9, 4.0)
        cube(0.7 + random.random() * 0.6, 0.5 + random.random() * 0.4, 0.4 + random.random() * 0.3, x=math.cos(a) * d, y=math.sin(a) * d, z=0.2, m=[STONE(), STONE2()][i % 2], rot=(random.uniform(-0.4, 0.4), random.uniform(-0.4, 0.4), random.uniform(0, 3)), bev=0.06)
    cyl(2.4, 0.3, z=0.15, m=STONED(), verts=12)
    export('ruin_tower')

# ---------------------------------------------------------------- Sarkophag (Länge entlang X)
def sarcophagus():
    clear()
    cube(2.3, 1.05, 0.2, z=0.1, m=STONED(), bev=0.04); cube(2.1, 0.9, 0.62, z=0.5, m=STONE2(), bev=0.05)
    cube(2.3, 1.08, 0.16, z=0.88, m=STONE(), bev=0.05); cube(1.9, 0.7, 0.1, z=0.99, m=STONE2(), bev=0.04)
    for xx in (-0.7, 0, 0.7):
        for s in (-1, 1): cube(0.36, 0.04, 0.34, x=xx, y=s * 0.46, z=0.5, m=STONED(), bev=0.02)
    cube(0.9, 0.12, 0.03, z=1.05, m=STONED(), bev=0); cube(0.12, 0.42, 0.03, x=0.2, z=1.05, m=STONED(), bev=0)
    export('sarcophagus')

# ---------------------------------------------------------------- Feuerschale auf Dreibein
def brazier():
    clear()
    for k in range(3):
        a = k * 2 * math.pi / 3
        cube(0.07, 0.07, 1.25, x=math.cos(a) * 0.26, y=math.sin(a) * 0.26, z=0.6, m=IRON(), rot=(math.sin(a) * 0.28, -math.cos(a) * 0.28, 0), bev=0.01)
    cyl(0.5, 0.3, z=1.2, m=IRON(), verts=10, r2=0.3); torus(0.5, 0.04, z=1.34, m=IRON())
    for i in range(6):
        a = i * 1.05; cube(0.2, 0.16, 0.14, x=math.cos(a) * 0.22, y=math.sin(a) * 0.22, z=1.36, m=mat('coal', 0x1c1512), rot=(a, a * 0.7, a), bev=0.03)
    cyl(0.28, 0.06, z=1.36, m=mat('ember', 0xff5a1a, emit=3.0), verts=8)
    export('brazier')

for f in (door_wood, gate_iron, well, lectern, portal, altar, padlock, cart, graves, roof, ruin, sarcophagus, brazier):
    f()
print('fertig')
