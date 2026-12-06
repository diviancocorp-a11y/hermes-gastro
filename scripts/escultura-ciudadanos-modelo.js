import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

// Fuente de las mallas para crear-escultura-ciudadanos.py. Las coordenadas
// siguen las fotografías de la maqueta. Esta herramienta solo se ejecuta al modelar.

// Estudio de la maqueta. Cada nudo registra posición, dos radios de sección
// y torsión. Los dos trazos se cruzan en planos diferentes, también al dorso.
function trazo(nudos) {
  const eje = new T.CatmullRomCurve3(nudos.map(([x, y, z]) => new T.Vector3(x, y, z)));
  const vertices = [], indices = [];
  const lados = 18, anillos = (nudos.length - 1) * 7;
  for (let i = 0; i <= anillos; i++) {
    const t = i / anillos, punto = eje.getPoint(t), tangente = eje.getTangent(t);
    const lateral = new T.Vector3(tangente.y, -tangente.x, 0).normalize();
    const fondo = new T.Vector3().crossVectors(tangente, lateral).normalize();
    const k = Math.min(Math.floor(i / 7), nudos.length - 2);
    const f = T.MathUtils.smoothstep(i / 7 - k, 0, 1);
    const radio = (j) => T.MathUtils.lerp(nudos[k][j], nudos[k + 1][j], f);
    const a = radio(3), b = radio(4), giro = radio(5);
    for (let j = 0; j < lados; j++) {
      const angulo = j / lados * Math.PI * 2;
      const u = a * Math.cos(angulo), v = b * Math.sin(angulo);
      const vertice = punto.clone()
        .addScaledVector(lateral, u * Math.cos(giro) - v * Math.sin(giro))
        .addScaledVector(fondo, u * Math.sin(giro) + v * Math.cos(giro));
      vertices.push(...vertice.toArray());
      if (i < anillos) {
        const p = i * lados + j, q = i * lados + (j + 1) % lados;
        indices.push(p, q, p + lados, q, q + lados, p + lados);
      }
    }
  }
  for (let j = 1; j < lados - 1; j++) {
    const fin = anillos * lados;
    indices.push(0, j + 1, j, fin, fin + j, fin + j + 1);
  }
  const forma = new T.BufferGeometry();
  forma.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  forma.setIndex(indices);
  forma.computeVertexNormals();
  return forma;
}

function caratula() {
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = 768;
  const ctx = lienzo.getContext('2d');
  ctx.translate(384, 384);
  ctx.fillStyle = '#715237';
  ctx.fillRect(-384, -384, 768, 768);
  ctx.fillStyle = '#302c29';
  ctx.beginPath(); ctx.arc(0, 0, 379, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#826246';
  ctx.beginPath(); ctx.arc(0, 0, 291, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b69c72';
  for (const r of [289, 297, 369]) {
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.lineWidth = 2; ctx.stroke();
  }
  const romanos = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  ctx.font = '39px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#cab693';
  romanos.forEach((hora, i) => {
    ctx.save(); ctx.rotate(i * Math.PI / 6); ctx.fillText(hora, 0, -331); ctx.restore();
  });
  const textura = new T.CanvasTexture(lienzo);
  textura.colorSpace = T.SRGBColorSpace;
  return textura;
}

export function crearModelo() {
  const obra = new T.Group();
  const metal = (color, roughness = .34, metalness = .76) =>
    new T.MeshStandardMaterial({ color, metalness, roughness });
  const bronce = metal(0xa36b40), oro = metal(0xba934e), eslabon = metal(0x776048, .43);
  const piedra = metal(0x383938, .67, .18), borde = metal(0x8a7352, .4);
  function pieza(geometria, material, x = 0, y = 0, z = 0) {
    const malla = new T.Mesh(geometria, material);
    malla.position.set(x, y, z); obra.add(malla);
    return malla;
  }
  function base(superior, inferior, altura, y, material) {
    return pieza(new T.CylinderGeometry(superior, inferior, altura, 96), material, 0, y);
  }
  base(1.88, 2.02, .16, .08, piedra);
  base(1.84, 1.91, .11, .20, borde);
  base(1.78, 1.85, .11, .31, piedra);
  base(1.74, 1.79, .055, .39, borde);
  base(1.62, 1.68, .18, .50, piedra);
  const reloj = pieza(new T.CircleGeometry(1.62, 96), new T.MeshStandardMaterial({
    map: caratula(), roughness: .55, metalness: .34,
  }), 0, .593);
  reloj.rotation.x = -Math.PI / 2;
  const placa = document.createElement('canvas');
  placa.width = placa.height = 384;
  const inscripcion = placa.getContext('2d');
  inscripcion.fillStyle = '#b99565'; inscripcion.fillRect(0,0,384,384);
  inscripcion.strokeStyle = '#775939'; inscripcion.lineWidth = 4;
  inscripcion.beginPath(); inscripcion.arc(192,192,181,0,Math.PI*2); inscripcion.stroke();
  inscripcion.fillStyle = '#34271e'; inscripcion.textAlign = 'center';
  inscripcion.font = 'bold 28px Georgia, serif'; inscripcion.fillText('LIBERTAD Y PAZ',192,175);
  inscripcion.font = '22px Georgia, serif'; inscripcion.fillText('Milagro Camacho C.',192,217);
  const textoPlaca = new T.CanvasTexture(placa); textoPlaca.colorSpace = T.SRGBColorSpace;
  const medallon = pieza(new T.CircleGeometry(.43,64), new T.MeshStandardMaterial({
    map:textoPlaca, roughness:.5, metalness:.3,
  }), 0,.34,1.83);
  medallon.rotation.x = -.7;

  // Un trazo sube desde el pie derecho al olivo. El otro pasa por delante
  // de la cadera y conecta el pie izquierdo con la cadena suspendida.
  pieza(trazo([
    [.70,.58,-.14,.065,.092,-.4], [.54,1.08,-.11,.060,.065,-.1],
    [.18,1.70,-.07,.088,.080,.25], [-.09,2.21,-.10,.097,.083,-.6],
    [-.22,2.66,-.05,.075,.077,-.1], [-.17,2.95,-.03,.062,.086,.5],
    [-.13,3.16,-.02,.068,.061,.3], [-.23,3.48,-.02,.068,.052,-.1],
    [-.27,3.82,.00,.046,.043,.3], [-.28,4.21,.03,.042,.041,0],
    [-.33,4.33,.04,.049,.036,-.5], [-.34,4.37,.04,.018,.020,0],
  ]), bronce);
  pieza(trazo([
    [-.88,.58,.14,.062,.087,.4], [-.60,1.08,.15,.064,.069,.1],
    [-.25,1.78,.09,.079,.085,.6], [.07,2.27,.08,.120,.095,-.5],
    [.07,2.44,.08,.101,.084,.2], [-.10,2.75,.07,.083,.074,-.6],
    [-.08,2.87,.06,.061,.066,-.3], [.09,3.08,.055,.074,.074,.4],
    [.19,3.09,.045,.068,.070,-.2], [.44,2.83,.065,.059,.057,.4],
    [.68,2.68,.095,.044,.045,.4], [.77,2.62,.115,.031,.034,.4],
    [.85,2.62,.125,.039,.031,.1],
  ]), bronce);
  const tete = pieza(new T.SphereGeometry(.169, 32, 24), bronce, .084, 3.44, .05);
  tete.scale.set(.97, 1.08, .94);
  pieza(new T.CylinderGeometry(.016, .019, .21, 12), bronce, .096, 3.18, .05);

  function tubo(puntos, radio, material) {
    const curva = new T.CatmullRomCurve3(puntos.map(p => new T.Vector3(...p)));
    return pieza(new T.TubeGeometry(curva, 20, radio, 8, false), material);
  }
  tubo([[-.34,4.34,.04],[-.33,4.58,.04],[-.26,4.89,.06],[-.08,5.23,.08]], .014, oro);
  function hoja(desde, hasta, ancho) {
    const a = new T.Vector3(...desde), b = new T.Vector3(...hasta);
    const eje = b.clone().sub(a), normal = new T.Vector3(-eje.y, eje.x, 0).normalize();
    const vertices = [], indices = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12, perfil = Math.sin(Math.PI * t);
      const centro = a.clone().addScaledVector(eje, t);
      centro.z += .035 * perfil;
      for (const lado of [-1, 0, 1]) {
        const p = centro.clone().addScaledVector(normal, lado * ancho * perfil);
        if (lado === 0) p.z += .025 * perfil;
        vertices.push(...p.toArray());
      }
      if (i < 12) for (let j = 0; j < 2; j++) {
        const k = i * 3 + j;
        indices.push(k, k+3, k+1, k+1, k+3, k+4);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    g.setIndex(indices); g.computeVertexNormals(); pieza(g, oro);
  }
  oro.side = T.DoubleSide;
  for (let i = 0; i < 4; i++) {
    const t = i / 4, y = 4.50 + t * .68, x = -.34 + t * t * .22;
    hoja([x,y,.05],[x-.15+t*.11,y+.23,.02-i*.015],.040);
    hoja([x,y+.036,.05],[x+.17+t*.11,y+.20,.10+i*.01],.041);
  }
  hoja([-.14,5.05,.075],[-.01,5.32,.10],.039);

  function anillo(x, y, z, inclinacion, giro, roto = false) {
    const aro = pieza(new T.TorusGeometry(.073, .021, 8, 28, roto ? Math.PI * 1.48 : Math.PI * 2), eslabon, x,y,z);
    aro.scale.set(.85,1.38,1);
    aro.rotation.order = 'ZXY'; aro.rotation.set(inclinacion, giro, -.16);
    return aro;
  }
  anillo(.86,2.62,.13,0,.15).rotation.z = 1.17;
  anillo(.79,2.50,.13,.17,1.07);
  anillo(.75,2.35,.13,.08,.20);
  anillo(.74,2.20,.15,-.15,1.01);
  anillo(.76,2.05,.17,.04,.09,true).rotation.z = -1.07;
  anillo(1.00,1.44,.12,.08,.25,true).rotation.z = .48;
  anillo(1.05,1.29,.13,.1,.99);
  anillo(1.05,1.14,.15,.13,.1);
  anillo(.99,.99,.22,.31,.93);
  anillo(.96,.845,.27,.43,.34);
  anillo(.94,.70,.31,.88,.90);
  const cadena = new T.CatmullRomCurve3([
    new T.Vector3(.94,.65,.32), new T.Vector3(.64,.65,.63),
    new T.Vector3(.11,.65,.57), new T.Vector3(-.39,.65,.77),
    new T.Vector3(-.86,.65,.38), new T.Vector3(-.95,.65,.10),
  ]);
  const pasos = Math.round(cadena.getLength() / .145);
  const vertical = new T.Vector3(0,1,0);
  for (let i = 0; i <= pasos; i++) {
    const p = cadena.getPointAt(i/pasos), eje = cadena.getTangentAt(i/pasos);
    const aro = anillo(p.x,p.y,p.z,0,0);
    const lateral = new T.Vector3().crossVectors(eje,vertical).normalize();
    aro.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(lateral,eje,vertical));
    aro.rotateY(i % 2 ? .85 : .12);
  }
  return obra;
}

export async function exportarBase() {
  const modelo = crearModelo();
  const nombres = ['Base', 'Filete', 'Grada', 'FileteSuperior', 'Zocalo', 'Reloj',
    'Placa', 'TrazoOlivo', 'TrazoCadena', 'Cabeza', 'Cuello', 'Tallo'];
  const superficies = ['Piedra', 'Filete', 'Piedra', 'Filete', 'Piedra', 'Reloj',
    'Inscripcion', 'Bronce', 'Bronce', 'Bronce', 'Bronce', 'Olivo'];
  modelo.children.forEach((pieza, i) => {
    pieza.name = nombres[i] || (i < 21 ? 'Hoja' + i : 'Cadena' + i);
    pieza.material.name = superficies[i] || (i < 21 ? 'Olivo' : 'Eslabon');
  });
  const datos = await new GLTFExporter().parseAsync(modelo, { binary: true });
  return Array.from(new Uint8Array(datos));
}
