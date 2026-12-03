"""Secuencia animada del hero de GSP: el video que avanza con el scroll.

Usa la escena de gsp-blender-hero.py (torre, balancin, tanques, luces, camaras) y
anima el petroleo cuadro a cuadro con trayectorias fijas, asi la secuencia es
estable al ir para adelante y para atras:
  0.0 - 0.45 s  la torre quieta sobre el papel
  0.45 s        el pozo revienta: la columna sube y sale por arriba del cuadro
  1 - 3.5 s     cortinas, gotas y lluvia de crudo; charcos al pie
  2.4 - 3.9 s   el crudo salpica la "lente" hasta cubrir toda la pantalla
  4.0 s         (con la pantalla tapada) la escena pasa a la noche: negro y contraluz verde
  4.0 - 4.9 s   el crudo de la lente se escurre hacia abajo y deja ver la torre tenue

blender --background --python scripts/gsp-blender-secuencia.py -- --out DIR --formato 16x9
  [--cuadros 1,40,90 | 1-120] [--samples 48] [--scale 100] [--res 0.16]
Salida: DIR/<formato>/0001.png ... (despues se arma el mp4 con ffmpeg, ver LEEME de la plantilla)
"""
import argparse
import math
import os
import random
import sys
import time

import bpy
from mathutils import Matrix, Vector

args = argparse.ArgumentParser()
args.add_argument('--out', required=True)
args.add_argument('--formato', choices=['16x9', '9x16'], default='16x9')
args.add_argument('--samples', type=int, default=48)
args.add_argument('--scale', type=int, default=100)
args.add_argument('--res', type=float, default=0.16)
args.add_argument('--cuadros', default='')
args.add_argument('--fps', type=int, default=24)
args.add_argument('--dur', type=float, default=5.0)
op = args.parse_args(sys.argv[sys.argv.index('--') + 1:])

# ---------------------------------------------------------------- escena base
aqui = os.path.dirname(os.path.abspath(__file__))
fuente = os.path.join(aqui, 'gsp-blender-hero.py')
g = {'__name__': 'gsp_hero_escena', '__file__': fuente}
argv = sys.argv
sys.argv = ['blender', '--', '--out', op.out, '--solo', '-', '--sin-blend',
            '--samples', str(op.samples), '--res', str(op.res)]
exec(compile(open(fuente, encoding='utf-8').read(), fuente, 'exec'), g)
sys.argv = argv

scene = bpy.context.scene
Malla, ICO, CORONA, PISO, NIVELES = g['Malla'], g['ICO'], g['CORONA'], g['PISO'], g['NIVELES']
esquina, petroleo, col_pet, modo = g['esquina'], g['petroleo'], g['col_pet'], g['modo']

# el petroleo estatico de las fotos se reemplaza por el animado
for nombre in ('Petroleo', 'Gotas'):
    ob = bpy.data.objects.get(nombre)
    if ob:
        bpy.data.objects.remove(ob, do_unlink=True)


def familia(nombre, res, col):
    mbd = bpy.data.metaballs.new(nombre)
    mbd.resolution = max(res * 3, 0.05)
    mbd.render_resolution = res
    mbd.threshold = 0.6
    mbd.materials.append(petroleo)
    col.objects.link(bpy.data.objects.new(nombre, mbd))
    return mbd


col_lente = bpy.data.collections.new('Lente')
scene.collection.children.link(col_lente)
crudo = familia('Crudo', op.res, col_pet)
lente = familia('Lente', 0.008, col_lente)
# crudo sobre el vidrio: negro tinta, poco brillo, para que la pantalla tapada sea negra y no parda
mat_lente = g['material']('Crudo en la lente', g['lin'](g['TINTA']), 0.0, 0.3)
if 'Specular IOR Level' in g['bsdf'](mat_lente).inputs:
    g['bsdf'](mat_lente).inputs['Specular IOR Level'].default_value = 0.25
# brilla apenas en tinta: tapada, la pantalla queda del mismo negro que el fondo final
g['bsdf'](mat_lente).inputs['Emission Color'].default_value = g['lin'](g['TINTA'])
g['bsdf'](mat_lente).inputs['Emission Strength'].default_value = 1.0
lente.materials.clear()
lente.materials.append(mat_lente)
me_gotas = bpy.data.meshes.new('GotasSec')
me_gotas.materials.append(petroleo)
col_pet.objects.link(bpy.data.objects.new('GotasSec', me_gotas))


def vaciar(mbd):
    try:
        mbd.elements.clear()
    except AttributeError:
        while len(mbd.elements):
            mbd.elements.remove(mbd.elements[0])


def bola(mbd, co, r, tipo='BALL', tam=None, rot=None):
    el = mbd.elements.new(type=tipo)
    el.co = co
    el.radius = r
    el.stiffness = 2.0
    if tam:
        el.size_x, el.size_y, el.size_z = tam
    if rot is not None:
        el.rotation = rot


def gota(malla, co, r, dirv, estira):
    rot = Vector(dirv).to_track_quat('Z', 'Y').to_matrix().to_4x4()
    malla.copiar(ICO, Matrix.Translation(Vector(co)) @ rot @ Matrix.Diagonal((r, r, r * estira, 1)))


def suave(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)


# ---------------------------------------------------------------- guion fijo (semilla)
azar = random.Random(7)
T0, VCOL, G, DE = 0.45, 45.0, 22.0, 0.025
T_NOCHE, T_FIN_LENTE = 4.0, 4.85

columna = []
z = CORONA + 0.6
while z < 80:
    h = z - CORONA
    r = 1.0 + 0.09 * h + azar.uniform(-0.2, 0.3)
    bulto = None
    if h > 4 and azar.random() < 0.6:
        bulto = (azar.uniform(0, 2 * math.pi), azar.uniform(0.35, 0.6))
    columna.append((z, azar.uniform(-0.15, 0.15), azar.uniform(-0.15, 0.15), r, bulto))
    z += 0.3

cortinas = []
for i in range(18):
    zs = azar.uniform(52, 74)
    cortinas.append(dict(
        th=azar.uniform(0, 2 * math.pi), zs=zs, r0=azar.uniform(1.8, 3.5), vh=azar.uniform(0.8, 4.8),
        vz=azar.uniform(0, 2.5), grosor=azar.uniform(0.45, 0.7), corte=azar.uniform(0.12, 0.35),
        ts=T0 + (zs - CORONA) / VCOL + azar.uniform(0.05, 0.6)))

lluvia = [dict(ts=azar.uniform(T0 + 0.6, 4.2), x=azar.gauss(0, 13), y=azar.uniform(-14, 10),
               z0=azar.uniform(48, 60), r=azar.uniform(0.1, 0.22), e=azar.uniform(3.2, 5.0))
          for _ in range(600)]

charcos = []
for _ in range(70):
    a, d = azar.uniform(0, 2 * math.pi), azar.uniform(0, 13)
    charcos.append(((d * math.cos(a), d * math.sin(a), 0.05), azar.uniform(1.2, 2.4), azar.uniform(1.3, 3.4)))
for _ in range(25):
    a, d = azar.uniform(0, 2 * math.pi), azar.uniform(0, 4.5)
    charcos.append(((d * math.cos(a), d * math.sin(a), PISO + 0.05), azar.uniform(0.8, 1.5), azar.uniform(1.6, 3.4)))

chorreos = []
for i in range(4):
    for _ in range(9):
        p = esquina(i, 0).lerp(esquina(i, NIVELES), azar.uniform(0.5, NIVELES - 0.5) / NIVELES)
        chorreos.append((Vector((p.x * 1.03, p.y * 1.03, p.z)), azar.uniform(0.22, 0.32), azar.uniform(1.4, 3.2)))

# salpicaduras en la lente, en coordenadas del cuadro (-0.5..0.5) y radios en S = lado corto
salpicones = []
for _ in range(80):
    s = dict(ts=2.5 + 1.35 * azar.random() ** 0.6, u=azar.uniform(-0.6, 0.6), v=azar.uniform(-0.6, 0.6),
             r=azar.uniform(0.04, 0.16), cae=azar.uniform(0.03, 0.1), sat=[], hilo=azar.uniform(0.25, 0.7))
    for _ in range(azar.randint(3, 7)):
        a = azar.uniform(0, 2 * math.pi)
        s['sat'].append((a, azar.uniform(1.15, 2.4), azar.uniform(0.07, 0.2)))
    salpicones.append(s)


def poblar(t):
    vaciar(crudo)
    gotas = Malla()
    if t >= T0:
        tope = CORONA + VCOL * (t - T0)
        for z, jx, jy, r, bulto in columna:
            if z > tope:
                break
            h = z - CORONA
            amp = 0.35 * min(1, h / 10)
            x = amp * math.sin(z * 0.5 - 9 * t) + jx
            y = amp * math.cos(z * 0.45 - 7 * t) + jy
            rr = r * (1.35 if tope - z < 3 else 1.0)
            bola(crudo, (x, y, z), rr)
            if bulto:
                a, f = bulto
                a += 2.5 * t
                bola(crudo, (x + rr * 0.95 * math.cos(a), y + rr * 0.95 * math.sin(a), z), rr * f)

    for i, c in enumerate(cortinas):
        if t < c['ts']:
            continue
        cx, cy = math.cos(c['th']), math.sin(c['th'])
        n = int((t - c['ts']) / DE) + 1
        for k in range(n - 1, -1, -1):
            a = t - (c['ts'] + k * DE)
            d = c['r0'] + c['vh'] * a
            zz = c['zs'] + c['vz'] * a - G * a * a / 2
            vzz = c['vz'] - G * a
            if zz < 0.3:
                if vzz < 0:
                    break
                continue
            caida = (c['zs'] - zz) / c['zs']
            if caida < c['corte']:
                bola(crudo, (d * cx, d * cy, zz), c['grosor'] * (1 - caida * 0.55))
            else:
                rk = random.Random(i * 100003 + k)
                if rk.random() < 0.3:
                    gota(gotas, (d * cx + rk.uniform(-1.2, 1.2), d * cy + rk.uniform(-1.2, 1.2),
                                 zz + rk.uniform(-0.8, 0.8)),
                         rk.uniform(0.14, 0.3), (c['vh'] * cx, c['vh'] * cy, vzz), rk.uniform(3.0, 4.8))

    for l in lluvia:
        a = t - l['ts']
        if a < 0:
            continue
        zz = l['z0'] - 4 * a - G * a * a / 2
        if zz > 0.2:
            gota(gotas, (l['x'], l['y'], zz), l['r'], (0, 0, -1), l['e'])

    for co, r, tap in charcos:
        s = suave((t - tap) / 1.2)
        if s > 0.05:
            bola(crudo, co, r * s, 'ELLIPSOID', (1, 1, 0.12))
    for p, r, tap in chorreos:
        if t > tap:
            bola(crudo, (p.x, p.y, p.z - 0.6 * (t - tap)), r, 'ELLIPSOID', (1, 1, 3.0))

    me_gotas.clear_geometry()
    me_gotas.from_pydata([tuple(v) for v in gotas.v], [], gotas.f)
    me_gotas.polygons.foreach_set('use_smooth', [True] * len(me_gotas.polygons))
    me_gotas.update()


def poblar_lente(t, cam_ob, formato):
    """Crudo pegado a la lente: una placa a 1.2 m de la camara, en sus coordenadas."""
    vaciar(lente)
    cam = cam_ob.data
    d = 1.2
    grande = d * cam.sensor_width / cam.lens
    if formato == '16x9':
        W, H = grande, grande * 9 / 16
    else:
        W, H = grande * 9 / 16, grande
    cx, cy = cam.shift_x * grande, cam.shift_y * grande
    S = min(W, H)
    M = cam_ob.matrix_world
    rot = cam_ob.matrix_world.to_quaternion()
    baja = 0.0
    if t > T_NOCHE:
        baja = min(1.0, (t - T_NOCHE) / (T_FIN_LENTE - T_NOCHE)) ** 2 * 1.8
    if baja >= 1.79:
        return

    def punto(u, v):
        return M @ Vector((cx + u * W, cy + (v - baja) * H, -d))

    for s in salpicones:
        e = t - s['ts']
        if e < 0:
            continue
        crece = 1 - (1 - min(1.0, e / 0.12)) ** 3
        resbala = max(0.0, e - 0.12) * s['cae']
        bola(lente, punto(s['u'], s['v'] - resbala), s['r'] * S * crece, 'ELLIPSOID',
             (1, 1 + 6 * resbala, 0.2), rot)
        # gotitas que saltan alrededor del impacto
        for a, dist, f in s['sat']:
            du = math.cos(a) * dist * s['r'] * S / W
            dv = math.sin(a) * dist * s['r'] * S / H
            bola(lente, punto(s['u'] + du, s['v'] + dv - resbala * 0.5), s['r'] * S * f * crece, 'ELLIPSOID',
                 (1, 1, 0.2), rot)
        # chorreon que baja desde el borde inferior de la mancha
        if e > s['hilo']:
            largo = min(0.5, (e - s['hilo']) * 0.35)
            v0 = s['v'] - resbala - s['r'] * S / H * 0.8
            for j in range(8):
                fr = j / 7
                bola(lente, punto(s['u'], v0 - largo * fr), s['r'] * S * (0.28 - 0.12 * fr), 'ELLIPSOID',
                     (1, 1.6, 0.2), rot)
    # la mancha que termina de tapar todo
    paso = 0.3 * S
    filas, cols = int(H / paso) + 2, int(W / paso) + 2
    sem = random.Random(31)
    for fi in range(filas):
        for co in range(cols):
            ts = sem.uniform(3.55, 3.9)
            e = t - ts
            if e < 0:
                continue
            crece = 1 - (1 - min(1.0, e / 0.12)) ** 3
            u = (co + 0.5) / cols - 0.5 + sem.uniform(-0.03, 0.03)
            v = (fi + 0.5) / filas - 0.5 + sem.uniform(-0.03, 0.03)
            bola(lente, punto(u, v), 0.42 * S * crece, 'ELLIPSOID', (1, 1.2, 0.25), rot)


# ---------------------------------------------------------------- render
r = scene.render
cam_ob, ancho, alto = g['CAMS'][op.formato]
scene.camera = cam_ob
r.resolution_x, r.resolution_y = (1600, 900) if op.formato == '16x9' else (900, 1600)
r.resolution_percentage = op.scale
r.film_transparent = False
r.image_settings.color_mode = 'RGB'
for nombre in ('Torre', 'Balancin', 'Tanques', 'Suelo'):
    bpy.data.collections[nombre].hide_render = False

total = int(round(op.dur * op.fps))
cuadros = []
for parte in [p for p in op.cuadros.split(',') if p.strip()]:
    if '-' in parte:
        a, b = parte.split('-')
        cuadros += list(range(int(a), int(b) + 1))
    else:
        cuadros.append(int(parte))
cuadros = cuadros or list(range(1, total + 1))

carpeta = os.path.join(op.out, op.formato)
os.makedirs(carpeta, exist_ok=True)
t_ini = time.time()
for f in cuadros:
    t = (f - 1) / op.fps
    noche = t >= T_NOCHE
    modo('final' if noche else 'dia')
    col_pet.hide_render = noche
    if not noche:
        poblar(t)
    poblar_lente(t, cam_ob, op.formato)
    r.filepath = os.path.join(carpeta, f'{f:04d}.png')
    t0 = time.time()
    bpy.ops.render.render(write_still=True)
    print(f'[gsp-secuencia] {op.formato} {f:04d}/{total} t={t:.2f}s {time.time() - t0:.1f}s', flush=True)
print(f'[gsp-secuencia] listo en {time.time() - t_ini:.0f}s', flush=True)
