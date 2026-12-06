"""Reconstruye la interpretación de Libertad y Paz con Blender 5.3.

Desde el repo, con las dependencias de desarrollo y Chromium de Playwright instalados:
  blender -b -P scripts/crear-escultura-ciudadanos.py -- --salida /ruta/de/trabajo

Genera el editable .blend, el GLB y su póster en la carpeta indicada. Para usar una
base exportada previamente, añadir --origen /ruta/estudio-origen.glb. Las agujas
marcan las 05:21 de Caracas del 3 de enero de 2026.
"""
import argparse
import math
import subprocess
import sys
import tempfile
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector, noise

argumentos = argparse.ArgumentParser()
argumentos.add_argument('--salida', required=True, type=Path)
argumentos.add_argument('--origen', type=Path)
args = argumentos.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
dest = args.salida.resolve()
dest.mkdir(parents=True, exist_ok=True)
carpeta_temporal = tempfile.TemporaryDirectory(prefix='cdm-escultura-')
base = Path(carpeta_temporal.name)
repo = Path(__file__).resolve().parent.parent
origen = args.origen.resolve() if args.origen else base / 'estudio-origen.glb'

if not args.origen:
    # La carátula y la inscripción fuente se dibujan con Canvas 2D en Chromium.
    # Rolldown y Playwright provienen de las dependencias de desarrollo del repo.
    preparar = """
import { rolldown } from 'rolldown';
import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const build = await rolldown({ input:resolve('scripts/escultura-ciudadanos-modelo.js'), platform:'browser' });
const { output } = await build.generate({format:'iife', name:'FuenteCDM',inlineDynamicImports:true});
await build.close();
const browser=await chromium.launch({headless:true});
try {
  const page=await browser.newPage();
  await page.addScriptTag({content:output.find(x=>x.type==='chunk').code});
  const datos=await page.evaluate(()=>FuenteCDM.exportarBase());
  await writeFile(process.argv[1],Buffer.from(datos));
} finally {await browser.close()}
"""
    subprocess.run(['node', '--input-type=module', '-e', preparar, str(origen)], cwd=repo, check=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(origen))


rng=np.random.default_rng(1824)
size=256
def field(grid):
    a=rng.random((grid,grid)); x=np.arange(size)*grid/size; y=x.copy()
    i=x.astype(int); j=y.astype(int); u=x-i; u=u*u*(3.-2.*u); v=u[:,None]
    v0=a[j[:,None],i]*(1-u)+a[j[:,None],(i+1)%grid]*u
    v1=a[((j+1)%grid)[:,None],i]*(1-u)+a[((j+1)%grid)[:,None],(i+1)%grid]*u
    return v0*(1-v)+v1*v
coarse=field(8); medium=field(29); granos=field(85); fine=field(128)
sur=coarse*.30+medium*.23+granos*.29+fine*.10+rng.random((size,size))*.08
h=sur-.50; dx=(np.roll(h,1,1)-np.roll(h,-1,1))*1.45; dy=(np.roll(h,1,0)-np.roll(h,-1,0))*1.45
normal=np.stack([dx,dy,np.ones_like(h)],axis=-1); normal/=np.linalg.norm(normal,axis=-1,keepdims=True); normal=normal*.5+.5
orm=np.stack([np.ones_like(h),np.clip(.26+.28*medium+.24*granos-.12*fine,.19,.84),np.clip(.76+.22*coarse,0,1)],axis=-1)
def image(name,arr):
    im=bpy.data.images.new(name,width=size,height=size,alpha=False)
    im.colorspace_settings.name='Non-Color'
    p=np.concatenate([arr,np.ones((size,size,1))],axis=-1).astype('float32')
    im.pixels.foreach_set(p.ravel()); im.filepath_raw=str(base/(name+'.png')); im.file_format='PNG'; im.save(); im.pack();return im
norm=image('Microrelieve_de_fundicion',normal); props=image('Rugosidad_y_metal',orm)
def textura(nodes, im):
    n=nodes.new('ShaderNodeTexImage'); n.image=im; return n
for material in bpy.data.materials:
    name=material.name
    if name not in ['Bronce','Olivo','Eslabon','Piedra','Filete']:continue
    tree=material.node_tree; nodes=tree.nodes; links=tree.links
    p=next(n for n in nodes if n.type=='BSDF_PRINCIPLED')
    color=nodes.new('ShaderNodeVertexColor');color.layer_name='Acabado';links.new(color.outputs['Color'],p.inputs['Base Color'])
    n=nodes.new('ShaderNodeNormalMap'); n.inputs['Strength'].default_value=.65 if name=='Piedra' else .37
    links.new(textura(nodes,norm).outputs['Color'],n.inputs['Color']);links.new(n.outputs['Normal'],p.inputs['Normal'])
    if name=='Piedra':
        p.inputs['Metallic'].default_value=.10;p.inputs['Roughness'].default_value=.65
    else:
        sep=nodes.new('ShaderNodeSeparateColor');links.new(textura(nodes,props).outputs['Color'],sep.inputs[0])
        links.new(sep.outputs['Green'],p.inputs['Roughness']);links.new(sep.outputs['Blue'],p.inputs['Metallic'])
tones={'Bronce':((.34,.147,.059),(.055,.068,.048)),'Olivo':((.45,.275,.107),(.11,.095,.043)),'Eslabon':((.21,.108,.048),(.049,.064,.050)),'Piedra':((.04,.048,.050),(.023,.029,.030)),'Filete':((.255,.168,.085),(.061,.073,.057))}
for ob in list(bpy.context.scene.objects):
    if ob.type!='MESH' or not ob.active_material:continue
    mat=ob.active_material.name
    if mat not in tones:continue
    mesh=ob.data
    if ob.name.startswith('Hoja'):
        mod=ob.modifiers.new('Espesor de cada hoja','SOLIDIFY');mod.thickness=.009
        mod=ob.modifiers.new('Borde del limbo','BEVEL');mod.width=.002;mod.segments=2
    if ob.name in ['Base','Grada','Zocalo','Filete','FileteSuperior']:
        mod=ob.modifiers.new('Bisel del borde','BEVEL');mod.width=.012;mod.segments=3
        mod=ob.modifiers.new('Normales de piedra pulida','WEIGHTED_NORMAL')
    # Variación en el volumen de fundición; la textura de rugosidad se mantiene
    # separada de las variaciones de color para conservar la lectura del bronce.
    attr=mesh.color_attributes.new(name='Acabado',type='FLOAT_COLOR',domain='POINT')
    mesh.color_attributes.active_color=attr; mesh.color_attributes.default_color_name=attr.name
    warm=np.array(tones[mat][0]); ox=np.array(tones[mat][1])
    for i,v in enumerate(mesh.vertices):
        w=ob.matrix_world @ v.co
        n1=noise.noise(w*3.2); n2=noise.noise(w*11.4); n3=noise.noise(w*36.)
        mix=np.clip(.26+n1*.64+n2*.28,0.,.92)
        rgb=(warm*(1-mix)+ox*mix)*(1+n2*.22+n3*.12)
        attr.data[i].color=(*rgb,1.)
        if mat=='Bronce' and not ob.name.startswith('Cuello'):
            v.co+=v.normal * (.0035*n2+.0012*n3)
    uv=mesh.uv_layers.active or mesh.uv_layers.new(name='UVMap')
    for face in mesh.polygons:
        for idx in face.loop_indices:
            w = ob.matrix_world @ mesh.vertices[mesh.loops[idx].vertex_index].co
            a=(w.x*.78+w.y*.63)*2.7;b=(w.z+.24*w.y)*2.7
            uv.data[idx].uv=(a,b)
    mesh.update()
def hand(name, length,width,z, angle):
    # Las mallas quedan centradas sobre el pivote. La orientación final se
    # decide en el visor con la hora de la autora, sin editar el GLB.
    verts=[(-width*.55,-.13,z),(width*.55,-.13,z),(width*.47,.16,z),(width*.27,length*.84,z),(0,length,z),(-width*.27,length*.84,z),(-width*.47,.16,z)]
    m=bpy.data.meshes.new(name);m.from_pydata(verts,[],[tuple(range(len(verts)))]);m.update()
    o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);o.rotation_euler.z=angle
    mat=bpy.data.materials.get('Agujas') or bpy.data.materials.new('Agujas');mat.use_nodes=True
    p=mat.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(.31,.19,.07,1);p.inputs['Metallic'].default_value=.87;p.inputs['Roughness'].default_value=.27
    o.data.materials.append(mat)
    so=o.modifiers.new('Espesor del metal','SOLIDIFY');so.thickness=.017
    be=o.modifiers.new('Bisel de la aguja','BEVEL');be.width=.006;be.segments=2
hand('AgujaHoras',.66,.110,.621,0);hand('AgujaMinutos',1.10,.070,.651,0)
bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,radius=.084,location=(0,0,.666))
eje=bpy.context.object;eje.name='EjeReloj';eje.scale=(1,1,.45);eje.data.materials.append(bpy.data.materials['Agujas'])

for name,degrees in [('AgujaHoras',160.5),('AgujaMinutos',126)]:
    bpy.data.objects[name].rotation_euler.z=-math.radians(degrees)
    print(name, degrees)
for name, dz in [('AgujaHoras',.123),('AgujaMinutos',.123),('EjeReloj',.123)]:
    o=bpy.data.objects[name];o.location.z+=dz
    if name.startswith('Aguja'):
        for v in o.data.vertices:v.co.y*=1.12
mat=bpy.data.materials.get('Agujas'); shader=mat.node_tree.nodes.get('Principled BSDF')
shader.inputs['Base Color'].default_value=(.042,.031,.022,1)
shader.inputs['Roughness'].default_value=.35
bpy.ops.wm.save_as_mainfile(filepath=str(dest/'Libertad-y-Paz-0521.blend'))
bpy.ops.export_scene.gltf(filepath=str(dest/'libertad-y-paz.glb'),export_format='GLB',export_apply=True)
def apuntar(o,q):
    o.rotation_euler=(Vector(q)-o.location).to_track_quat('-Z','Y').to_euler()
def softbox(name, p, color, potencia, ancho, q=(0,0,2.4), alto=None):
    luz=bpy.data.lights.new(name,'AREA'); luz.shape='RECTANGLE';luz.size=ancho;luz.size_y=alto or ancho
    luz.energy=potencia;luz.color=color
    o=bpy.data.objects.new(name,luz);bpy.context.collection.objects.link(o);o.location=p;apuntar(o,q)
softbox('Ventana cálida',(-4,-5,7),(1,.86,.68),820,4.8,alto=2.5)
softbox('Reflejo estrecho',(4,-3,5),(.79,.89,1),430,1.2,alto=5)
softbox('Recorte del contorno',(1,2,6),(1,.78,.51),1050,3.4,alto=2.3)
cam=bpy.data.cameras.new('Cámara');cam.type='ORTHO';cam.ortho_scale=6.22
o=bpy.data.objects.new('Cámara',cam);bpy.context.collection.objects.link(o);o.location=(.25,-11.5,6.75);apuntar(o,(0,0,2.42))
s=bpy.context.scene;s.camera=o;s.render.engine='CYCLES';s.cycles.samples=18;s.cycles.use_denoising=True
s.world=bpy.data.worlds.new('Rebote de estudio');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.35,.39,.41,1);s.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.55
s.render.film_transparent=True;s.render.resolution_x=530;s.render.resolution_y=710;s.render.resolution_percentage=100
s.render.image_settings.file_format='WEBP';s.render.image_settings.quality=91;s.render.image_settings.color_mode='RGBA'
s.render.filepath=str(dest/'poster-estudio.webp');bpy.ops.render.render(write_still=True)
