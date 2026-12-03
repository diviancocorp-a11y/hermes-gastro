"""Piezas del hero de GSP Tecnole para armar la secuencia en Higgsfield.

Modela una torre de perforacion terrestre generica (no la del logo), el balancin,
los tanques y el chorro de petroleo, y renderiza:
  16x9/ y 9x16/  01-inicio (dia, sin petroleo), 02-chorro (el pozo expulsa
                 petroleo), 03-final (todo negro, la torre apenas marcada)
  piezas/        torre, balancin y petroleo sueltos con fondo transparente
  gsp-hero.blend la escena, para retocar a mano

blender --background --python scripts/gsp-blender-hero.py -- --out DIR
  [--engine EEVEE|CYCLES] [--samples 64] [--scale 100] [--solo 16x9/01-inicio,...]
"""
import argparse
import math
import os
import random
import sys
import time

import bmesh
import bpy
from mathutils import Matrix, Vector

args = argparse.ArgumentParser()
args.add_argument('--out', required=True)
args.add_argument('--engine', choices=['EEVEE', 'CYCLES'], default='EEVEE')
args.add_argument('--samples', type=int, default=64)
args.add_argument('--scale', type=int, default=100)
args.add_argument('--solo', default='')
args.add_argument('--sin-blend', action='store_true')
args.add_argument('--res', type=float, default=0.14, help='resolucion de render de los metaballs')
op = args.parse_args(sys.argv[sys.argv.index('--') + 1:])
os.makedirs(op.out, exist_ok=True)
random.seed(1998)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def lin(hexa):
    """sRGB hex -> RGBA lineal, para que el color se vea igual en el render."""
    hexa = hexa.lstrip('#')
    out = []
    for i in (0, 2, 4):
        c = int(hexa[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (*out, 1.0)


# Paleta de la plantilla (gsp.css): tinta, suave, vivo.
TINTA, SUAVE, VIVO = '#0F1411', '#F0F3F0', '#4CC264'


def coleccion(nombre):
    c = bpy.data.collections.new(nombre)
    scene.collection.children.link(c)
    return c


def material(nombre, color, metal=0.0, rugosidad=0.5, coat=0.0):
    m = bpy.data.materials.new(nombre)
    try:
        m.use_nodes = True
    except Exception:
        pass
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = color
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rugosidad
    if 'Coat Weight' in b.inputs:
        b.inputs['Coat Weight'].default_value = coat
    m.diffuse_color = color
    return m


def bsdf(m):
    return m.node_tree.nodes.get('Principled BSDF')


acero = material('Acero pintado', lin('#1A1E1C'), 0.0, 0.55)
petroleo = material('Petroleo crudo', (0.012, 0.008, 0.004, 1), 0.0, 0.06, coat=0.6)
suelo_mat = material('Suelo', lin('#C9CEC8'), 0.0, 0.9)
tanque_mat = material('Tanques', lin('#2A302C'), 0.0, 0.6)


class Malla:
    """Acumula geometria copiando primitivas ya armadas. bmesh.ops sobre una malla que
    crece tarda ~40 ms por primitiva: con miles de gotas la escena no terminaba de armarse."""

    def __init__(self):
        self.v, self.f = [], []

    def copiar(self, tpl, m):
        vs, fs = tpl
        o = len(self.v)
        self.v += [m @ c for c in vs]
        self.f += [[o + i for i in cara] for cara in fs]

    def cara(self, pts):
        o = len(self.v)
        self.v += [Vector(c) for c in pts]
        self.f.append(list(range(o, o + len(pts))))
        return list(range(o, o + len(pts)))


def plantilla(op_nombre, **kw):
    bm = bmesh.new()
    getattr(bmesh.ops, op_nombre)(bm, **kw)
    out = ([v.co.copy() for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces])
    bm.free()
    return out


CUBO = plantilla('create_cube', size=1)
ICO = plantilla('create_icosphere', subdivisions=2, radius=1.0)
CILS = {}


def cilindro(seg):
    if seg not in CILS:
        CILS[seg] = plantilla('create_cone', cap_ends=True, cap_tris=False, segments=seg,
                              radius1=1, radius2=1, depth=1)
    return CILS[seg]


def objeto(nombre, malla, mats, col, suave=False):
    me = bpy.data.meshes.new(nombre)
    me.from_pydata([tuple(c) for c in malla.v], [], malla.f)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    for m in mats:
        me.materials.append(m)
    if suave:
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    me.update()
    ob = bpy.data.objects.new(nombre, me)
    col.objects.link(ob)
    return ob


def barra(bm, a, b, r, seg=8):
    a, b = Vector(a), Vector(b)
    d = b - a
    rot = d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    m = Matrix.Translation((a + b) / 2) @ rot @ Matrix.Diagonal((r, r, d.length, 1))
    bm.copiar(cilindro(seg), m)


def caja(bm, centro, dims, rot=None):
    m = Matrix.Translation(Vector(centro))
    if rot:
        m = m @ rot
    bm.copiar(CUBO, m @ Matrix.Diagonal((*dims, 1)))


def prisma(bm, pts_xz, ancho, origen):
    """Poligono en el plano XZ extruido en Y (cabeza de caballo, contrapesos)."""
    o = Vector(origen)
    a = [o + Vector((x, -ancho / 2, z)) for x, z in pts_xz]
    b = [o + Vector((x, ancho / 2, z)) for x, z in pts_xz]
    bm.cara(a)
    bm.cara(b[::-1])
    n = len(pts_xz)
    for i in range(n):
        j = (i + 1) % n
        bm.cara((a[i], a[j], b[j], b[i]))


# ---------------------------------------------------------------- torre
col_torre = coleccion('Torre')
PISO = 3.5          # altura de la mesa de perforacion
ALTO = 30.0         # torre sobre la mesa
BASE, TOPE = 3.2, 0.9
NIVELES = 10
CORONA = PISO + ALTO
signos = [(1, 1), (-1, 1), (-1, -1), (1, -1)]


def esquina(i, nivel):
    t = nivel / NIVELES
    w = BASE + (TOPE - BASE) * t
    sx, sy = signos[i % 4]
    return Vector((sx * w, sy * w, PISO + ALTO * t))


bm = Malla()
for i in range(4):
    barra(bm, esquina(i, 0), esquina(i, NIVELES), 0.2, 10)
for n in range(NIVELES + 1):
    for i in range(4):
        barra(bm, esquina(i, n), esquina(i + 1, n), 0.09, 6)
for n in range(NIVELES):
    for i in range(4):
        barra(bm, esquina(i, n), esquina(i + 1, n + 1), 0.065, 6)
        barra(bm, esquina(i + 1, n), esquina(i, n + 1), 0.065, 6)
# subestructura: mesa, columnas y cruces
caja(bm, (0, 0, PISO - 0.25), (10, 10, 0.5))
for i in range(4):
    sx, sy = signos[i]
    barra(bm, (sx * 4.6, sy * 4.6, 0), (sx * 4.6, sy * 4.6, PISO - 0.5), 0.22, 8)
for i in range(4):
    sx, sy = signos[i]
    tx, ty = signos[(i + 1) % 4]
    barra(bm, (sx * 4.6, sy * 4.6, 0), (tx * 4.6, ty * 4.6, PISO - 0.5), 0.08, 6)
    barra(bm, (tx * 4.6, ty * 4.6, 0), (sx * 4.6, sy * 4.6, PISO - 0.5), 0.08, 6)
# rampa (V-door) y caseta del perforador
caja(bm, (0, -9.0, 1.75), (2.0, 9.6, 0.25), Matrix.Rotation(math.radians(-20), 4, 'X'))
caja(bm, (-4.0, 3.4, PISO + 1.3), (2.4, 2.8, 2.6))
# plataforma del enganchador y bloque corona
nivel_mono = 7
w = BASE + (TOPE - BASE) * nivel_mono / NIVELES + 0.6
caja(bm, (0, 0, PISO + ALTO * nivel_mono / NIVELES), (w * 2, w * 2, 0.18))
caja(bm, (0, 0, CORONA + 0.45), (2.6, 2.6, 0.9))
for i in range(4):
    sx, sy = signos[i]
    barra(bm, (sx * 1.3, sy * 1.3, CORONA + 0.9), (sx * 1.3, sy * 1.3, CORONA + 1.9), 0.05, 6)
for i in range(4):
    sx, sy = signos[i]
    tx, ty = signos[(i + 1) % 4]
    barra(bm, (sx * 1.3, sy * 1.3, CORONA + 1.9), (tx * 1.3, ty * 1.3, CORONA + 1.9), 0.05, 6)
# cables, aparejo y tuberia
APAREJO = 19.0
for dx in (-0.18, -0.06, 0.06, 0.18):
    barra(bm, (dx, 0, CORONA), (dx, 0, APAREJO + 0.6), 0.03, 5)
caja(bm, (0, 0, APAREJO), (0.7, 0.45, 1.3))
barra(bm, (0, 0, APAREJO - 0.6), (0, 0, PISO), 0.13, 8)
objeto('Torre', bm, [acero], col_torre)

# ---------------------------------------------------------------- balancin
col_bal = coleccion('Balancin')
bm = Malla()
P = Vector((21.0, 30.0, 0))
caja(bm, P + Vector((0, 0, 0.25)), (11, 1.8, 0.5))
for sy in (-0.9, 0.9):
    barra(bm, P + Vector((0.6, sy, 0.5)), P + Vector((0.6, 0, 5.6)), 0.14, 8)
barra(bm, P + Vector((-2.2, 0, 0.5)), P + Vector((0.6, 0, 5.6)), 0.12, 8)
viga = Matrix.Rotation(math.radians(5), 4, 'Y')
caja(bm, P + Vector((0.6, 0, 5.95)), (10.0, 0.45, 0.65), viga)
prisma(bm, [(0, 0.6), (0.9, 0.35), (1.55, -0.3), (1.85, -1.2), (1.8, -2.0),
            (1.1, -2.0), (0.9, -1.0), (0.3, -0.2), (0, -0.3)], 0.55, P + Vector((5.0, 0, 5.7)))
caja(bm, P + Vector((-3.6, 0, 1.3)), (1.6, 1.1, 1.6))
for sy in (-0.75, 0.75):
    prisma(bm, [(0, 0), (-1.7, -0.6), (-2.0, 0.4), (-1.5, 1.4), (0.2, 0.5)], 0.28,
           P + Vector((-3.3, sy, 1.9)))
    barra(bm, P + Vector((-4.6, sy, 2.4)), P + Vector((-4.3, sy * 0.4, 5.7)), 0.08, 6)
caja(bm, P + Vector((-6.2, 0, 0.95)), (1.6, 0.9, 0.9))
barra(bm, P + Vector((6.75, 0, 3.6)), P + Vector((6.75, 0, 0.5)), 0.05, 6)
for z, r in ((0.5, 0.35), (1.0, 0.25), (1.4, 0.4)):
    barra(bm, P + Vector((6.75, 0, z - 0.2)), P + Vector((6.75, 0, z + 0.2)), r, 12)
objeto('Balancin', bm, [acero], col_bal)

# ---------------------------------------------------------------- tanques y suelo
col_tan = coleccion('Tanques')
bm = Malla()
for i, (x, y) in enumerate(((10.5, 2.0), (14.5, 2.0), (12.5, 6.5))):
    caja(bm, (x, y, 1.4), (3.4, 6.0, 2.8))
for x in range(8, 18, 2):
    barra(bm, (x, -4.5, 0.3), (x, -4.5, 0.9), 0.08, 6)
for z in (0.95, 1.25):
    barra(bm, (7.0, -4.2, z), (18.0, -4.2, z), 0.18, 10)
objeto('Tanques', bm, [tanque_mat], col_tan)

col_suelo = coleccion('Suelo')
bm = Malla()
bm.cara(((-400, -400, 0), (400, -400, 0), (400, 400, 0), (-400, 400, 0)))
objeto('Suelo', bm, [suelo_mat], col_suelo)

# ---------------------------------------------------------------- petroleo
col_pet = coleccion('Petroleo')
mb = bpy.data.metaballs.new('Petroleo')
mb.resolution = 0.5
mb.render_resolution = op.res
mb.threshold = 0.6
mb.materials.append(petroleo)
col_pet.objects.link(bpy.data.objects.new('Petroleo', mb))


def bola(co, r, tipo='BALL', tam=None):
    el = mb.elements.new(type=tipo)
    el.co = co
    el.radius = r
    el.stiffness = 2.0
    if tam:
        el.size_x, el.size_y, el.size_z = tam


gotas = Malla()


def gota(co, r, dirv, estira=2.4):
    rot = Vector(dirv).to_track_quat('Z', 'Y').to_matrix().to_4x4()
    m = Matrix.Translation(Vector(co)) @ rot @ Matrix.Diagonal((r, r, r * estira, 1))
    gotas.copiar(ICO, m)


# columna: sale de la corona, se ensancha y se pierde arriba del cuadro
z = CORONA + 0.6
fase = random.uniform(0, 6)
while z < 76:
    h = z - CORONA
    r = 1.0 + 0.09 * h + random.uniform(-0.2, 0.3)
    x = 0.35 * math.sin(z * 0.7 + fase) * min(1, h / 10) + random.uniform(-0.15, 0.15)
    y = 0.35 * math.cos(z * 0.6 + fase) * min(1, h / 10) + random.uniform(-0.15, 0.15)
    bola((x, y, z), r)
    if h > 4 and random.random() < 0.6:
        a = random.uniform(0, 2 * math.pi)
        bola((x + r * 0.95 * math.cos(a), y + r * 0.95 * math.sin(a), z), r * random.uniform(0.35, 0.6))
    z += 0.3

# lo que cae: cortinas gruesas que se abren desde arriba y se cortan en gotas grandes
G = 9.8
for _ in range(18):
    th = random.uniform(0, 2 * math.pi)
    zs = random.uniform(52, 74)
    r0 = random.uniform(1.8, 3.5)
    vh = random.uniform(0.8, 4.8)
    vz = random.uniform(0, 2.5)
    cx, cy = math.cos(th), math.sin(th)
    grosor = random.uniform(0.45, 0.7)
    t, corte = 0.0, random.uniform(0.12, 0.35)
    while True:
        x = (r0 + vh * t) * cx
        y = (r0 + vh * t) * cy
        zz = zs + vz * t - G * t * t / 2
        if zz < 0.4 or abs(x) > 45:
            break
        caida = (zs - zz) / zs
        vel = Vector((vh * cx, vh * cy, vz - G * t))
        if caida < corte:
            bola((x, y, zz), grosor * (1 - caida * 0.55))
        elif random.random() < 0.3:
            # gotas sueltas, corridas de la trayectoria para que no caigan en fila
            gota((x + random.uniform(-1.2, 1.2), y + random.uniform(-1.2, 1.2), zz + random.uniform(-0.8, 0.8)),
                 random.uniform(0.14, 0.3), vel, random.uniform(3.0, 4.8))
        t += 0.38 / max(vel.length, 0.5)

# lluvia suelta, mas densa cerca del pozo
for _ in range(220):
    gota((random.gauss(0, 13), random.uniform(-14, 10), random.uniform(1, 58)),
         random.uniform(0.1, 0.22), (0, 0, -1), random.uniform(3.2, 5.0))

# charcos al pie y chorreado por las patas
for _ in range(70):
    a, d = random.uniform(0, 2 * math.pi), random.uniform(0, 13)
    bola((d * math.cos(a), d * math.sin(a), 0.05), random.uniform(1.2, 2.4), 'ELLIPSOID', (1, 1, 0.12))
for _ in range(25):
    a, d = random.uniform(0, 2 * math.pi), random.uniform(0, 4.5)
    bola((d * math.cos(a), d * math.sin(a), PISO + 0.05), random.uniform(0.8, 1.5), 'ELLIPSOID', (1, 1, 0.12))
for i in range(4):
    for _ in range(9):
        n = random.uniform(0.5, NIVELES - 0.5)
        p = esquina(i, 0).lerp(esquina(i, NIVELES), n / NIVELES)
        bola((p.x * 1.03, p.y * 1.03, p.z), random.uniform(0.22, 0.32), 'ELLIPSOID', (1, 1, 3.0))
objeto('Gotas', gotas, [petroleo], col_pet, suave=True)

# ---------------------------------------------------------------- luces y mundo
mundo = bpy.data.worlds.new('Mundo')
scene.world = mundo
try:
    mundo.use_nodes = True
except Exception:
    pass
# El fondo que ve la camara y la luz que da el cielo van separados: el cielo blanco del
# papel, pero iluminando poco, para que el petroleo se vea negro y no gris.
nodos = mundo.node_tree.nodes
fondo = nodos.get('Background')
luz_cielo = nodos.new('ShaderNodeBackground')
camino = nodos.new('ShaderNodeLightPath')
mezcla = nodos.new('ShaderNodeMixShader')
salida = nodos.get('World Output')
enl = mundo.node_tree.links
enl.new(camino.outputs['Is Camera Ray'], mezcla.inputs[0])
enl.new(luz_cielo.outputs[0], mezcla.inputs[1])
enl.new(fondo.outputs[0], mezcla.inputs[2])
enl.new(mezcla.outputs[0], salida.inputs['Surface'])


def sol(nombre, rot, color, fuerza, angulo=0.04):
    li = bpy.data.lights.new(nombre, 'SUN')
    li.color = color[:3]
    li.energy = fuerza
    li.angle = angulo
    ob = bpy.data.objects.new(nombre, li)
    ob.rotation_euler = [math.radians(v) for v in rot]
    scene.collection.objects.link(ob)
    return ob


sol_dia = sol('Sol', (52, 0, -38), lin('#FFF6E6'), 2.6)
contras = [sol('Contra verde ' + str(i), (-62, 0, rz), lin(VIVO), 5.0, 0.02) for i, rz in enumerate((28, -28))]


def camara(nombre, loc, shift_y, ancho, alto):
    cam = bpy.data.cameras.new(nombre)
    cam.lens = 35
    cam.sensor_width = 36
    cam.shift_y = shift_y
    ob = bpy.data.objects.new(nombre, cam)
    ob.location = loc
    ob.rotation_euler = (math.radians(90), 0, 0)
    scene.collection.objects.link(ob)
    return ob, ancho, alto


CAMS = {
    '16x9': camara('Cam 16x9', (-14.8, -86.4, 8), 0.15, 1920, 1080),
    '9x16': camara('Cam 9x16', (-5.0, -58.0, 8), 0.30, 1080, 1920),
}


def modo(cual):
    """dia: papel claro y sol. final: tinta, la torre empapada y recortada en verde."""
    final = cual == 'final'
    fondo.inputs[0].default_value = lin(TINTA) if final else lin('#FFFFFF')
    fondo.inputs[1].default_value = 1.0
    luz_cielo.inputs[0].default_value = lin(TINTA) if final else lin('#FFFFFF')
    luz_cielo.inputs[1].default_value = 1.0 if final else 0.35
    sol_dia.hide_render = final
    for c in contras:
        c.hide_render = not final
    b = bsdf(acero)
    b.inputs['Base Color'].default_value = (0.01, 0.01, 0.01, 1) if final else lin('#1A1E1C')
    b.inputs['Roughness'].default_value = 0.18 if final else 0.55
    s = bsdf(suelo_mat)
    s.inputs['Base Color'].default_value = lin(TINTA) if final else lin('#C9CEC8')
    s.inputs['Roughness'].default_value = 1.0 if final else 0.9
    if 'Specular IOR Level' in s.inputs:
        s.inputs['Specular IOR Level'].default_value = 0.0 if final else 0.5


# ---------------------------------------------------------------- render
r = scene.render
if op.engine == 'EEVEE':
    for nombre in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
        try:
            r.engine = nombre
            break
        except TypeError:
            continue
    scene.eevee.taa_render_samples = op.samples
    if hasattr(scene.eevee, 'use_raytracing'):
        scene.eevee.use_raytracing = True
else:
    r.engine = 'CYCLES'
    scene.cycles.samples = op.samples
    scene.cycles.use_denoising = True
scene.view_settings.view_transform = 'Standard'
r.resolution_percentage = op.scale
r.image_settings.file_format = 'PNG'
r.image_settings.color_mode = 'RGBA'

TODAS = ('Torre', 'Balancin', 'Tanques', 'Suelo', 'Petroleo')
TOMAS = []
for c in CAMS:
    TOMAS += [
        (f'{c}/01-inicio', c, 'dia', ('Torre', 'Balancin', 'Tanques', 'Suelo'), False),
        (f'{c}/02-chorro', c, 'dia', TODAS, False),
        (f'{c}/03-final', c, 'final', ('Torre', 'Balancin', 'Tanques', 'Suelo'), False),
    ]
TOMAS += [
    ('piezas/torre', '16x9', 'dia', ('Torre', 'Tanques'), True),
    ('piezas/balancin', '16x9', 'dia', ('Balancin',), True),
    ('piezas/petroleo', '16x9', 'dia', ('Petroleo',), True),
]
solo = {s.strip() for s in op.solo.split(',') if s.strip()}

for nombre, c, cual, visibles, transparente in TOMAS:
    if solo and nombre not in solo:
        continue
    modo(cual)
    for col in TODAS:
        bpy.data.collections[col].hide_render = col not in visibles
    cam, ancho, alto = CAMS[c]
    scene.camera = cam
    r.resolution_x, r.resolution_y = ancho, alto
    r.film_transparent = transparente
    r.filepath = os.path.join(op.out, nombre + '.png')
    print(f'[gsp-hero] renderizando {nombre}...', flush=True)
    t0 = time.time()
    bpy.ops.render.render(write_still=True)
    print(f'[gsp-hero] {nombre}: {time.time() - t0:.1f}s', flush=True)

if not op.sin_blend:
    modo('dia')
    for col in TODAS:
        bpy.data.collections[col].hide_render = False
    scene.camera = CAMS['16x9'][0]
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(op.out, 'gsp-hero.blend'), compress=True)
print('[gsp-hero] listo', flush=True)
