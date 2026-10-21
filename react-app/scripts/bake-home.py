"""The home page's warehouse, built in Blender with its light baked by Cycles.

    blender -b --factory-startup -P scripts/bake-home.py -- [--res 2048] [--samples 256] [--out dir]

Writes src/assets/home.glb (the static set; lightmap UVs on TEXCOORD_1, its scale on
the `lightmap` node's extras) and src/assets/home-light.webp (the lightmap). Robots,
totes, screens and the phase-two plan move, so facility.js builds those itself.

Coordinates are three.js's (y up, metres); a face's points go counter-clockwise seen
from the front. Batch.face turns them into Blender's z-up, and the glTF export turns
them back. Mesh names are `group-material`: facility.js hides a group (a wall, the
roof) while the camera is outside it, which is how the aerial shot sees in.
"""
import bpy, math, os, sys, time, warnings
import numpy as np
from mathutils import Vector

warnings.filterwarnings('ignore', category=DeprecationWarning)   # use_nodes: still needed to get a node tree in 5.1
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opt = lambda name, default: type(default)(argv[argv.index(name) + 1]) if name in argv else default
RES, SAMPLES = opt('--res', 2048), opt('--samples', 256)
OUT = opt('--out', os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'assets')))
rnd = lambda i: (math.sin(i * 12.9898) * 43758.5453) % 1.0   # a repeatable 0-1 hash of i


def lin(hexstr):   # sRGB hex -> linear rgb, which is what Blender's colour inputs take
    return tuple((c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
                 for c in (int(hexstr[i:i + 2], 16) / 255 for i in (1, 3, 5)))


bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene

# ---------- textures: drawn here with numpy, packed into the GLB as WebP ----------
# arrays are indexed [v, u] with v = 0 at the bottom, as Blender stores pixels

def image(name, rgb):
    h, w, _ = rgb.shape
    s = np.clip(rgb, 0, 1)
    s = np.where(s <= 0.0031308, s * 12.92, 1.055 * s ** (1 / 2.4) - 0.055)
    img = bpy.data.images.new(name, w, h, alpha=False)
    img.pixels.foreach_set(np.concatenate([s, np.ones((h, w, 1))], axis=2).astype(np.float32).ravel())
    img.pack()
    return img


def noise(n, sigma, seed, m=None):   # smooth noise that tiles, unit variance, blobs ~sigma px across
    w = np.random.default_rng(seed).standard_normal((n, m or n))
    fy, fx = np.meshgrid(np.fft.fftfreq(n), np.fft.fftfreq(m or n), indexing='ij')
    r = np.real(np.fft.ifft2(np.fft.fft2(w) * np.exp(-2 * (math.pi * sigma) ** 2 * (fx ** 2 + fy ** 2))))
    return r / r.std()


def concrete(tint, n=1024, seed=1, mottle=0.06):   # one 6 m slab: mottled, flecked, with its saw cut along two edges
    v = 1 + mottle * noise(n, 80, seed) + 0.03 * noise(n, 14, seed + 1) + 0.03 * noise(n, 1.5, seed + 2)
    v -= 0.18 * np.clip(noise(n, 0.8, seed + 3) - 2.2, 0, None)
    v[:2] *= 0.5; v[:, :2] *= 0.5
    return v[..., None] * np.array(lin(tint))


def panels(n=512):   # 4 m of insulated wall panel: a seam every metre, fine ribs between
    u = np.arange(n)
    v = (1 + 0.025 * noise(n, 50, 7)) * np.where(u % 16 < 2, 0.97, 1.0)[None, :] * np.where(u % 128 < 3, 0.78, 1.0)[None, :]
    return v[..., None] * np.array(lin('#e9e7df'))


def upright(n=512):   # 1 m of rack upright face, 128 px across: the beam slots, in pairs
    v = np.ones((n, 128))
    for y in range(4, n, 26):
        v[y:y + 14, 30:38] = 0.15; v[y:y + 14, 90:98] = 0.15
    v[:, :6] = 0.8; v[:, -6:] = 0.8   # folded edges catch less light
    return v[..., None] * np.array(lin('#2f5574'))


CARTON = 1024   # atlas: [0] small cartons, side  [1] big cartons, side  [2] tops  [3] stretch-wrapped, side
CELL = 1.2      # each quarter is 1.2 m of load face


def cartons():
    a = np.zeros((CARTON, CARTON, 3)); q = CARTON // 2; px = q / CELL
    kraft = np.array(lin('#b8915f')); tape = np.array(lin('#cfae7c')); label = np.array(lin('#f1efe8'))
    grain = 1 + 0.04 * noise(CARTON, 3, 11)

    def carton(v0, u0, h, w, i, top=False):   # one carton face, pixel box
        t = 0.88 + 0.2 * rnd(i)
        a[v0:v0 + h, u0:u0 + w] = kraft * t
        if top:   # the flaps' seam, taped down its length
            a[v0:v0 + h, u0 + w // 2 - 7:u0 + w // 2 + 7] = tape * t
        else:
            a[v0 + h - h // 8:v0 + h, u0:u0 + w] = tape * t   # tape over the top edge
            if rnd(i + 3) < 0.45:   # a shipping label, with a barcode
                lh, lw = int(h * 0.3), int(w * 0.32); lv, lu = v0 + int(h * 0.3), u0 + int(w * (0.12 + 0.4 * rnd(i + 5)))
                a[lv:lv + lh, lu:lu + lw] = label
                for b in range(lu + 4, lu + lw - 4, 3):
                    if rnd(i * 31 + b) < 0.55: a[lv + 4:lv + lh // 2, b:b + 2] = 0.05
        a[v0:v0 + h, u0:u0 + 2] *= 0.35; a[v0:v0 + 2, u0:u0 + w] *= 0.35   # the gap to the next carton
        a[v0 + h - 2:v0 + h, u0:u0 + w] *= 0.6

    def grid(v0, u0, cw, ch, seed, top=False):   # cartons edge to edge across the quarter
        e = lambda i, s: int(round(i * s * px))
        for r in range(int(round(CELL / ch))):
            for c in range(int(round(CELL / cw))):
                carton(v0 + e(r, ch), u0 + e(c, cw), e(r + 1, ch) - e(r, ch), e(c + 1, cw) - e(c, cw), seed + r * 7 + c, top)

    grid(0, 0, 0.4, 0.3, 100)          # small cartons, rows 0.3 m
    grid(0, q, 0.6, 0.4, 200)          # big cartons, rows 0.4 m
    grid(q, 0, 0.4, 0.3, 300, True)    # tops
    grid(q, q, 0.4, 0.3, 400)          # under the wrap
    w = a[q:, q:]                      # stretch wrap: a pale, streaky film over the cartons
    streak = 0.5 + 0.5 * np.clip(noise(q, 6, 12)[:, ::-1] * 0.5 + 0.5 * np.sin(np.add.outer(np.arange(q), np.arange(q)) / 9), -1, 1)
    w[:] = w * 0.45 + np.array(lin('#dfe3e0'))[None, None] * (0.5 + 0.08 * streak[..., None])
    return a * grain[..., None]


def wood(n=256):   # grain runs along u, the boards' length
    v = 1 + 0.1 * np.repeat(noise(n, 2, 22)[:, :1], n, axis=1) + 0.04 * noise(n, 8, 23)
    return v[..., None] * np.array(lin('#b89268'))


# ---------- materials ----------

MATS = {}


def material(name, color='#ffffff', rough=0.7, metal=0.0, img=None, emit=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; p = nt.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*lin(color), 1)
    p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
    if img:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = img
        nt.links.new(t.outputs['Color'], p.inputs['Base Color'])
    if emit:
        p.inputs['Emission Color'].default_value = (*lin(color), 1); p.inputs['Emission Strength'].default_value = emit
    MATS[name] = m
    return m


TEX = dict(floor=image('floor', concrete('#bdbab1')), yard=image('yard', concrete('#bcb9b1', seed=5, mottle=0.025)),
           panel=image('panel', panels()), upright=image('upright', upright()), carton=image('carton', cartons()),
           wood=image('wood', wood()))
material('floor', rough=0.35, img=TEX['floor'])        # power-floated concrete, sealed: it holds a soft reflection
material('yard', rough=0.9, img=TEX['yard'])
material('panel', rough=0.6, img=TEX['panel'])
material('plinth', '#b4b2ab', 0.85)
material('roof', '#dcdbd5', 0.8)
material('upright', rough=0.5, img=TEX['upright'])
material('beam', '#c8662f', 0.5)
material('brace', '#3a6282', 0.5)
material('wood', rough=0.85, img=TEX['wood'])
material('load', rough=0.8, img=TEX['carton'])
material('tape', '#d9aa2b', 0.6)                        # safety yellow, on the floor and the guards
material('bay', '#17675f', 0.6)                         # the site's accent: charging bays
material('steel', '#c3c6c3', 0.45, 0.6)
material('stand', '#59636a', 0.5, 0.3)
material('dark', '#272c2c', 0.5)
material('shell', '#e6e7e1', 0.35)
material('lens', '#fffaf0', emit=6)                     # not in the bake: the area lights stand in for it
material('sky', '#eef4fa', emit=3)                      # the skylights' glazing, likewise
material('proxy', '#e6e7e1', 0.4)                       # robots parked in the bake, for their shadows only
material('cable', '#3a3f3f', 0.6)                       # unlit by the bake; facility.js gives it a flat shade
MATS['ground'] = MATS['yard']                           # the far ground: the yard's material, lit by the probe

# ---------- geometry ----------

class Batch:
    """One mesh: faces of one material, in one group. lm is lightmap texel density
    relative to everything else; 0 keeps it out of the lightmap."""
    all = {}

    def __init__(s, group, mat, lm=1.0):
        s.group, s.mat, s.lm, s.v, s.f, s.uv, s.luv = group, mat, lm, [], [], [], []

    @classmethod
    def get(cls, group, mat, lm=1.0):
        return cls.all.setdefault((group, mat), cls(group, mat, lm))

    def face(s, pts, uvs=None):
        p = [Vector(q) for q in pts]
        t = (p[1] - p[0]).normalized(); n = t.cross(p[-1] - p[0]).normalized(); b = n.cross(t)
        i = len(s.v)
        s.v += [(q.x, -q.z, q.y) for q in p]
        s.f.append(tuple(range(i, i + len(p))))
        s.uv += uvs or [(q.dot(t), q.dot(b)) for q in p]                       # planar, in metres
        s.luv += [((q - p[0]).dot(t) * s.lm, (q - p[0]).dot(b) * s.lm) for q in p]   # its own island

# corners of each face of the unit cube, BL BR TR TL seen from outside
CUBE = dict(px=((1, 0, 1), (1, 0, 0), (1, 1, 0), (1, 1, 1)), nx=((0, 0, 0), (0, 0, 1), (0, 1, 1), (0, 1, 0)),
            pz=((0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)), nz=((1, 0, 0), (0, 0, 0), (0, 1, 0), (1, 1, 0)),
            py=((0, 1, 1), (1, 1, 1), (1, 1, 0), (0, 1, 0)), ny=((0, 0, 0), (1, 0, 0), (1, 0, 1), (0, 0, 1)))


def obox(b, o, X, Y, Z, only='px nx pz nz py ny', uv=None):   # corner o, edges X Y Z (right-handed)
    o, X, Y, Z = map(Vector, (o, X, Y, Z))
    for k in only.split():
        pts = [o + cx * X + cy * Y + cz * Z for cx, cy, cz in CUBE[k]]
        b.face(pts, uv(k, pts) if uv else None)


def box(b, x, y, z, sx, sy, sz, only='px nx pz nz py', uv=None):   # base centre x y z; no underside unless asked
    obox(b, (x - sx / 2, y, z - sz / 2), (sx, 0, 0), (0, sy, 0), (0, 0, sz), only, uv)


def bar(b, a, c, w, d, only='px nx py ny'):   # a member from a to c, w across, d deep; open ends
    a, c = Vector(a), Vector(c); Z = c - a; z = Z.normalized()
    x = Vector((0, 1, 0)).cross(z); x = x.normalized() if x.length > 1e-6 else Vector((1, 0, 0))
    y = z.cross(x)
    obox(b, a - x * w / 2 - y * d / 2, x * w, y * d, Z, only)


def tiled(scale):   # planar UVs, scaled: the texture repeats every `scale` metres
    def uv(k, pts):
        p = [Vector(q) for q in pts]; t = (p[1] - p[0]).normalized(); n = t.cross(p[3] - p[0]).normalized(); bb = n.cross(t)
        return [(q.dot(t) / scale, q.dot(bb) / scale) for q in p]
    return uv

# ---------- the building: x -21..17, z -9.5..10.5, 9.5 m to the roof deck ----------

X0, X1, Z0, Z1, H = -21.0, 17.0, -9.5, 10.5, 9.5
T = 0.3   # wall thickness

floor = Batch.get('main', 'floor')
floor.face([(X0, 0, Z1), (X1, 0, Z1), (X1, 0, Z0), (X0, 0, Z0)], tiled(6)('py', [(X0, 0, Z1), (X1, 0, Z1), (X1, 0, Z0), (X0, 0, Z0)]))


def ring(b, i, o):   # the ground between rectangles i and o, each [x0, x1, z0, z1], as four quads
    for xa, xb, za, zb in ((o[0], o[1], i[3], o[3]), (o[0], o[1], o[2], i[2]), (o[0], i[0], i[2], i[3]), (i[1], o[1], i[2], i[3])):
        pts = [(xa, 0, zb), (xb, 0, zb), (xb, 0, za), (xa, 0, za)]
        b.face(pts, tiled(6)('py', pts))


# the yard: baked for 12 m round the building, where it shades the ground; past that the
# ground is all open sky, so it borrows one patch of that light (the probe), set far off
SITE = (X0 - T, X1 + T, Z0 - T, Z1 + T); APRON = (SITE[0] - 12, SITE[1] + 12, SITE[2] - 12, SITE[3] + 12)
ring(Batch.get('main', 'yard', 0.3), SITE, APRON)   # dense enough that a texel's bleed is centimetres
ground = Batch('main', 'ground', 0); ring(ground, APRON, (-150, 150, -150, 150))
Batch.get('probe', 'yard').face([(-1, 0, 121), (1, 0, 121), (1, 0, 119), (-1, 0, 119)])

for g, (x, z, sx, sz, face) in dict(wall_back=((X0 + X1) / 2, Z0 - T / 2, X1 - X0 + 2 * T, T, 'pz'),
                                    wall_front=((X0 + X1) / 2, Z1 + T / 2, X1 - X0 + 2 * T, T, 'nz'),
                                    wall_left=(X0 - T / 2, (Z0 + Z1) / 2, T, Z1 - Z0, 'px'),
                                    wall_right=(X1 + T / 2, (Z0 + Z1) / 2, T, Z1 - Z0, 'nx')).items():
    box(Batch.get(g, 'plinth', 0.7), x, 0, z, sx, 1.2, sz, face)
    box(Batch.get(g, 'panel', 0.7 if g != 'wall_back' else 1.0), x, 1.2, z, sx, H + 0.25 - 1.2, sz, face + ' py', tiled(4))   # up to a parapet, open to the sky

# roof deck with skylights over the aisles: only faces that can be seen from inside
SKY_Z = [(-4.75, -3.25), (-0.75, 0.75), (3.25, 4.75)]
SKY_X = [(-19, -15), (-13, -9), (-7, -3), (-1, 3), (5, 9), (11, 15)]
xs = sorted({X0, X1, *[v for r in SKY_X for v in r]}); zs = sorted({Z0, Z1, *[v for r in SKY_Z for v in r]})   # between the walls
hole = lambda i, j: any(a <= xs[i] and xs[i + 1] <= b for a, b in SKY_X) and any(a <= zs[j] and zs[j + 1] <= b for a, b in SKY_Z)
roof = Batch.get('roof', 'roof', 0.25)
for i in range(len(xs) - 1):
    for j in range(len(zs) - 1):
        if hole(i, j): continue
        sides = ['ny'] + [k for k, (di, dj) in dict(px=(1, 0), nx=(-1, 0), pz=(0, 1), nz=(0, -1)).items()
                          if 0 <= i + di < len(xs) - 1 and 0 <= j + dj < len(zs) - 1 and hole(i + di, j + dj)]
        box(roof, (xs[i] + xs[i + 1]) / 2, H, (zs[j] + zs[j + 1]) / 2, xs[i + 1] - xs[i], 0.25, zs[j + 1] - zs[j], ' '.join(sides))
glaze = Batch.get('roof', 'sky', 0)
for a, b in SKY_X:
    for c, d in SKY_Z:
        glaze.face([(a, H + 0.2, c), (b, H + 0.2, c), (b, H + 0.2, d), (a, H + 0.2, d)])   # faces down

# steel roof beams across the span, every 6 m; they stop short of the walls, whose tops stay in
# view when the aerial shot hides the roof: a beam end pressed to the wall bakes a black patch there
for x in range(-18, 17, 6):
    box(Batch.get('roof', 'steel', 0.3), x, H - 0.55, (Z0 + Z1) / 2, 0.22, 0.55, Z1 - Z0 - 0.7, 'px nx ny pz nz')

# ---------- racking: four rows of six 2.7 m bays, four levels ----------

ROWS, RX0, BAY, LEVELS = [-6, -2, 2, 6], -17.6, 2.7, [0, 1.3, 2.6, 3.9]
RH = 5.2   # upright height


def load(x, y, z, i):   # a pallet and what is on it, base centre on the beam or floor
    w = Batch.get('main', 'wood')   # only the faces an aisle can see: every face is a lightmap island
    box(w, x, y + 0.122, z, 1.0, 0.022, 1.2, 'pz nz py')               # top deck
    for dz in (-0.55, 0, 0.55):
        box(w, x, y, z + dz, 1.0, 0.122, 0.1, 'pz nz')                  # blocks and bottom boards
    kind = int(rnd(i) * 10)
    q, rows, cw = (0, 0.3, 0.4) if kind < 5 else (1, 0.4, 0.6) if kind < 8 else (3, 0.3, 0.4)
    h = rows * (2 if rnd(i + 1) < 0.35 else 3) if q != 1 else 0.8
    sx, sz = 0.96, 1.14
    flip = rnd(i + 2) < 0.5   # mirrored half the time, so neighbouring loads don't repeat

    def uv(k, pts):   # side faces show a run of cartons from the load's base up; the top shows tops
        if k == 'py':
            return [(u / 2, 0.5 + v / 2) for u, v in ((0, 0), (sx / CELL, 0), (sx / CELL, sz / CELL), (0, sz / CELL))]
        f = (sx if k in ('pz', 'nz') else sz) / CELL
        us = (1, 1 - f, 1 - f, 1) if flip else (0, f, f, 0)   # flipped: read from the right-hand edge, which is a carton edge too
        return [((q % 2 + u) / 2, (q // 2 + v * h / CELL) / 2) for u, v in zip(us, (0, 0, 1, 1))]
    box(Batch.get('main', 'load'), x, y + 0.144, z, sx, h, sz, uv=uv)


for r, z in enumerate(ROWS):
    for b in range(7):
        x = RX0 + b * BAY
        for dz in (-0.5, 0.5):   # uprights: the slot texture once across each face, a metre per repeat up it
            box(Batch.get('main', 'upright'), x, 0, z + dz, 0.1, RH, 0.08, uv=lambda k, pts: [(c, q.y) for q, c in zip(pts, (0, 1, 1, 0))])
        for y0, y1, za, zb in ((0.15, 1.1, -0.5, 0.5), (1.1, 2.05, 0.5, -0.5), (2.05, 3.0, -0.5, 0.5), (3.0, 3.95, 0.5, -0.5), (3.95, 4.9, -0.5, 0.5)):
            bar(Batch.get('main', 'brace'), (x, y0, z + za), (x, y1, z + zb), 0.03, 0.05)   # frame bracing
        for y in (0.15, 4.9):
            bar(Batch.get('main', 'brace'), (x, y, z - 0.46), (x, y, z + 0.46), 0.03, 0.05)
    for b in range(6):
        x = RX0 + (b + 0.5) * BAY
        for l, y in enumerate(LEVELS):
            if l:
                for dz in (-0.5, 0.5):
                    box(Batch.get('main', 'beam'), x, y - 0.12, z + dz, BAY - 0.1, 0.12, 0.05, 'pz nz py ny')   # ends meet the uprights
            if r == 0 and b == 3 and l == 0: continue   # AMR-07's pick-up stand goes here
            for dx in (-0.66, 0.66):
                i = r * 100 + b * 10 + l * 2 + (dx > 0)
                if rnd(i) < 0.1: continue
                load(x + dx, y, z, i)
    for x in (RX0 - 0.35, RX0 + 6 * BAY + 0.35):   # end-of-row guards
        for dz in (-0.45, 0.45):
            box(Batch.get('main', 'tape'), x, 0, z + dz, 0.08, 0.45, 0.08)
        box(Batch.get('main', 'tape'), x, 0.3, z, 0.1, 0.12, 1.1, 'px nx pz nz py ny')

# AMR-07's pick-up stand, in front of row 0, bay 3: the tote waits on it at y 0.52
box(Batch.get('main', 'stand'), -8.15, 0.46, -5.25, 1.5, 0.06, 0.65, 'px nx pz nz py ny')
for dx in (-0.7, 0.7):
    for dz in (-0.28, 0.28):
        box(Batch.get('main', 'stand'), -8.15 + dx, 0, -5.25 + dz, 0.04, 0.46, 0.04, 'px nx pz nz')

# ---------- floor paint ----------

paint = lambda m, x, z, sx, sz: box(Batch.get('main', m), x, 0, z, sx, 0.004, sz, 'py')
for z in (-4, 0, 4):
    for dz in (-1.32, 1.32):
        paint('tape', -8.9, z + dz, 17.4, 0.08)

# ---------- pick station ----------

box(Batch.get('main', 'steel'), 1.6, 0.87, -5.3, 1.9, 0.05, 0.8, 'px nx pz nz py ny')
box(Batch.get('main', 'steel'), 1.6, 0.25, -5.3, 1.8, 0.03, 0.7, 'px nx pz nz py ny')
for dx in (-0.9, 0.9):
    for dz in (-0.35, 0.35):
        box(Batch.get('main', 'dark'), 1.6 + dx, 0, -5.3 + dz, 0.05, 0.87, 0.05, 'px nx pz nz')
box(Batch.get('main', 'dark'), 2.2, 0.92, -5.62, 0.06, 0.1, 0.06)
box(Batch.get('main', 'dark'), 2.2, 0.92, -5.62, 0.04, 0.32, 0.04)
box(Batch.get('main', 'dark'), 2.2, 1.02, -5.6, 0.7, 0.45, 0.04, 'px nx pz nz py ny')

# ---------- charging bays: four chargers on the back wall ----------

for x in (7, 9, 11, 13):
    box(Batch.get('main', 'shell'), x, 0.45, -9.36, 0.7, 1.1, 0.26, 'px nx pz py ny')
    box(Batch.get('main', 'dark'), x, 0.6, -9.225, 0.56, 0.9, 0.01, 'pz px nx py ny')       # front panel
    box(Batch.get('main', 'steel'), x, 1.55, -9.44, 0.08, 2.4, 0.08, 'px nx pz')            # conduit up the wall
    box(Batch.get('main', 'dark'), x, 0, -8.95, 0.6, 0.03, 0.3)                              # contact plate
    for dx, dz in ((-0.8, 0), (0.8, 0), (0, -1)):
        paint('bay', x + dx, -7.1 if dz else -8.2, 1.68 if dz else 0.08, 0.08 if dz else 2.2)

# the wall display's bezel; facility.js lays the live screen over it
box(Batch.get('main', 'dark'), 2.5, 3.6 - 1.908, -9.475, 6.616, 3.816, 0.05, 'pz px nx py ny')

# staging lane by the right wall
for i, z in enumerate((3.0, 4.6, 6.2, 7.8)):
    load(15.9, 0, z, 900 + i)
for x0, z0, x1, z1 in ((15.2, 2.2, 16.7, 2.2), (15.2, 8.6, 16.7, 8.6), (15.2, 2.2, 15.2, 8.6)):
    paint('tape', (x0 + x1) / 2, (z0 + z1) / 2, max(x1 - x0, 0.08), max(z1 - z0, 0.08))

# ---------- light fixtures ----------

FIX = [(x, z) for z in (-8, -4, 0, 4, 8) for x in (-16, -12, -8, -4)] + [(x, z) for z in (-7, -2.5, 2, 6.5) for x in (2.5, 7, 11.5, 15.5)]
for x, z in FIX:
    box(Batch.get('roof', 'steel', 0.3), x, 8.0, z, 1.45, 0.08, 0.32, 'px nx pz nz py ny')
    Batch.get('roof', 'lens', 0).face([(x - 0.65, 7.995, z + 0.11), (x + 0.65, 7.995, z + 0.11), (x + 0.65, 7.995, z - 0.11), (x - 0.65, 7.995, z - 0.11)][::-1])
    for dx in (-0.6, 0.6):   # hangers: too thin to be worth lightmap space
        bar(Batch.get('roof', 'cable', 0), (x + dx, 8.08, z), (x + dx, H, z), 0.012, 0.012)

# ---------- realize ----------

def realize(b):
    name = f'{b.group}-{b.mat}'   # three's loader drops dots from names
    me = bpy.data.meshes.new(name); me.from_pydata(b.v, [], b.f)
    me.uv_layers.new(name='UVMap').data.foreach_set('uv', np.array(b.uv, np.float32).ravel())
    if b.lm: me.uv_layers.new(name='LM').data.foreach_set('uv', (np.array(b.luv, np.float32) / LMAX).ravel())
    me.materials.append(MATS[b.mat]); me.validate(); me.update()
    ob = bpy.data.objects.new(name, me); S.collection.objects.link(ob)
    return ob


# every island starts at the origin in metres; the packer packs each into the UDIM tile nearest it,
# so they all go into the first tile first, keeping their relative sizes
LMAX = max(np.abs(np.array(b.luv)).max() for b in Batch.all.values() if b.lm)
objs = {k: realize(b) for k, b in Batch.all.items()}
baked = [o for (g, m), o in objs.items() if Batch.all[(g, m)].lm]
print('faces', sum(len(b.f) for b in Batch.all.values()), 'verts', sum(len(b.v) for b in Batch.all.values()), 'meshes', len(objs))

proxies = []   # the robots parked in bays 3 and 4, so their shadows are in the floor
for x in (11, 13):
    p = Batch('proxy', 'proxy', 0); box(p, x, 0, -8.2, 0.95, 0.46, 1.25); proxies.append(realize(p))

# ---------- light ----------

W = bpy.data.worlds.new('sky'); S.world = W; W.use_nodes = True
W.node_tree.nodes['Background'].inputs['Color'].default_value = (*lin('#cfe0f2'), 1)
W.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.2
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); S.collection.objects.link(sun)
sun.data.energy = 3.2; sun.data.angle = math.radians(1.5); sun.data.color = lin('#fff1dc')
az, el = math.radians(28), math.radians(60)   # from the front (+z), a little from the right, high
d = Vector((-math.sin(az) * math.cos(el), -math.sin(el), -math.cos(az) * math.cos(el)))   # the way the light travels
sun.rotation_euler = Vector((d.x, -d.z, d.y)).to_track_quat('-Z', 'Y').to_euler()
for x, z in FIX:
    ld = bpy.data.lights.new('fixture', 'AREA'); ld.shape = 'RECTANGLE'; ld.size, ld.size_y = 1.3, 0.22
    ld.energy = 110; ld.color = lin('#fff6ea')
    o = bpy.data.objects.new('fixture', ld); o.location = (x, -z, 7.99); S.collection.objects.link(o)

# ---------- bake ----------

S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'
S.cycles.samples = SAMPLES; S.cycles.seed = 7
S.cycles.max_bounces = 8; S.cycles.diffuse_bounces = 5; S.cycles.glossy_bounces = 2
S.cycles.transmission_bounces = 0; S.cycles.transparent_max_bounces = 2
S.cycles.sample_clamp_indirect = 6
for name in ('lens', 'sky'):
    for o in objs.values():
        if o.data.materials[0].name == name: o.hide_render = True   # the lights above stand in for them

light = bpy.data.images.new('light', RES, RES, float_buffer=True)
normal = bpy.data.images.new('normal', RES, RES, float_buffer=True)
for m in {o.data.materials[0] for o in baked}:
    n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.name = 'bake'; m.node_tree.nodes.active = n

bpy.ops.object.select_all(action='DESELECT')
for o in baked:
    o.data.uv_layers.active = o.data.uv_layers['LM']; o.select_set(True)
bpy.context.view_layer.objects.active = baked[0]
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
t0 = time.time()
bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=4 / RES, shape_method='AABB')
bpy.ops.object.mode_set(mode='OBJECT')


def lm_uvs(o):
    a = np.empty(len(o.data.loops) * 2, np.float32); o.data.uv_layers['LM'].data.foreach_get('uv', a)
    return a


uv = np.concatenate([lm_uvs(o) for o in baked])
print('packed in', round(time.time() - t0, 1), 's; uv range', uv.min(), uv.max())
assert uv.max() <= 1, f'{RES} px is too small for every island and its margin; bake at 1024 or more'


def bake(img, **kw):
    for o in baked:
        for m in o.data.materials: m.node_tree.nodes['bake'].image = img
    t = time.time(); bpy.ops.object.bake(margin=8, margin_type='EXTEND', use_clear=True, **kw); print('baked', kw.get('type'), round(time.time() - t, 1), 's')


bake(normal, type='NORMAL', normal_space='OBJECT')

# a random colour per face, for the denoiser's albedo guide: it reads the atlas as one picture,
# and an edge in the guide is what stops it smearing one island into the next
ids = bpy.data.images.new('ids', RES, RES, float_buffer=True)
idm = bpy.data.materials.new('id'); idm.use_nodes = True; nt = idm.node_tree; nt.nodes.clear()
at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'id'
em = nt.nodes.new('ShaderNodeEmission'); mo = nt.nodes.new('ShaderNodeOutputMaterial')
nt.links.new(at.outputs['Color'], em.inputs['Color']); nt.links.new(em.outputs['Emission'], mo.inputs['Surface'])
nt.nodes.active = nt.nodes.new('ShaderNodeTexImage'); nt.nodes.active.name = 'bake'
mats, rng = [o.data.materials[0] for o in baked], np.random.default_rng(3)
for o in baked:
    me = o.data; tot = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('loop_total', tot)
    col = np.c_[0.2 + 0.8 * rng.random((len(tot), 3)), np.ones(len(tot))]
    me.color_attributes.new('id', 'FLOAT_COLOR', 'CORNER').data.foreach_set('color', np.repeat(col, tot, axis=0).astype(np.float32).ravel())
    me.materials[0] = idm
S.cycles.samples = 1; bake(ids, type='EMIT'); S.cycles.samples = SAMPLES
for o, m in zip(baked, mats):
    o.data.materials[0] = m; o.data.color_attributes.remove(o.data.color_attributes['id'])

bake(light, type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'})

# denoise with OIDN, the face ids and baked normals guiding it so it keeps edges between surfaces
nz = np.empty(RES * RES * 4, np.float32); normal.pixels.foreach_get(nz)
nz = nz.reshape(-1, 4); nz[:, :3] = nz[:, :3] * 2 - 1; normal.pixels.foreach_set(nz.ravel())
tree = bpy.data.node_groups.new('denoise', 'CompositorNodeTree'); S.compositing_node_group = tree
tree.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
src = {k: tree.nodes.new('CompositorNodeImage') for k in ('light', 'albedo', 'normal')}
src['light'].image, src['albedo'].image, src['normal'].image = light, ids, normal
dn = tree.nodes.new('CompositorNodeDenoise'); dn.inputs['HDR'].default_value = True
out = tree.nodes.new('NodeGroupOutput')
tree.links.new(src['light'].outputs['Image'], dn.inputs['Image'])
tree.links.new(src['albedo'].outputs['Image'], dn.inputs['Albedo'])
tree.links.new(src['normal'].outputs['Image'], dn.inputs['Normal'])
tree.links.new(dn.outputs['Image'], out.inputs[0])
S.render.resolution_x = S.render.resolution_y = RES; S.render.resolution_percentage = 100
S.render.image_settings.file_format = 'OPEN_EXR'; S.render.image_settings.color_depth = '32'
tmp = os.path.join(bpy.app.tempdir, 'light.exr'); S.render.filepath = tmp
S.cycles.samples = 1
bpy.ops.render.render(write_still=True)
den = bpy.data.images.load(tmp)
lm = np.empty(RES * RES * 4, np.float32); den.pixels.foreach_get(lm); lm = lm.reshape(RES, RES, 4)[..., :3]
raw = np.empty(RES * RES * 4, np.float32); light.pixels.foreach_get(raw); raw = raw.reshape(RES, RES, 4)[..., :3]
print('lightmap raw p50 %.3f p99 %.3f max %.3f; denoised p50 %.3f p99.9 %.3f' % (
    np.percentile(raw, 50), np.percentile(raw, 99), raw.max(), np.percentile(lm, 50), np.percentile(lm, 99.9)))

# 8-bit: scaled so the brightest 0.1% clip, then gamma 2.2 (the WebP is read back as sRGB)
scale = float(np.percentile(lm, 99.9))
enc = np.clip(lm / scale, 0, 1) ** (1 / 2.2)
out_img = bpy.data.images.new('home-light', RES, RES, alpha=False)
out_img.pixels.foreach_set(np.concatenate([enc, np.ones((RES, RES, 1))], axis=2).astype(np.float32).ravel())
out_img.filepath_raw = os.path.join(OUT, 'home-light.webp'); out_img.file_format = 'WEBP'
S.render.image_settings.file_format = 'WEBP'; S.render.image_settings.quality = 92
out_img.save(filepath=out_img.filepath_raw, quality=92)

# ---------- export ----------

for p in proxies: bpy.data.objects.remove(p)
probe = objs.pop(('probe', 'yard')); centre = lm_uvs(probe).reshape(-1, 2).mean(0); bpy.data.objects.remove(probe)
far = realize(ground)   # every corner of the far ground reads the probe's light
far.data.uv_layers.new(name='LM').data.foreach_set('uv', np.tile(centre, len(far.data.loops)).astype(np.float32))
for o in objs.values(): o.hide_render = False
for m in MATS.values():
    if 'bake' in m.node_tree.nodes: m.node_tree.nodes.remove(m.node_tree.nodes['bake'])
note = bpy.data.objects.new('lightmap', None); S.collection.objects.link(note); note['scale'] = scale
for o in list(S.objects):
    if o.type == 'LIGHT': bpy.data.objects.remove(o)
# no normals: the set is unlit and lightmapped, so only the floor needs one, and facility.js makes it
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'home.glb'), export_format='GLB', export_image_format='WEBP',
                          export_texcoords=True, export_normals=False, export_extras=True, export_yup=True, export_apply=True)
print('DONE scale', scale)
