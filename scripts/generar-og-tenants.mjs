#!/usr/bin/env node
// Genera las tarjetas de vista previa (og:image) de los sitios con identidad
// propia: public/brand/og/<slug>.(png|jpg), 1200x630, una por tenant del mapa
// src/lib/ogTenants.js. Mas el icono de GSP (public/brand/gsp/icono.svg y
// icono-512.png), que sale del emblema del logo y sirve de favicon.
//
// Si se regenera una tarjeta, subir su `version` en src/lib/ogTenants.js:
// WhatsApp y Facebook cachean la imagen por URL.
//
// Uso:
//   NODE_ENV= node scripts/generar-og-tenants.mjs
//   NODE_ENV= node scripts/generar-og-tenants.mjs --tenant=ciudadanosdelmundo
//   (si falta el navegador: NODE_ENV= npx playwright install chromium)
//
// Mismo patron que generar-og-landing.mjs: HTML en memoria, origen falso con
// page.route que sirve archivos del repo, sin Vite y sin temporales. Cada
// tarjeta carga el CSS de SU plantilla y usa sus custom properties: la paleta
// y las fuentes salen de ahi. Antes de capturar se exige que las fuentes de la
// plantilla esten cargadas de verdad (si no, Chromium cae a una del sistema sin
// avisar y la imagen sale mal en silencio).
//
// Los textos salen de los modulos de contenido de cada plantilla cuando se
// pueden importar en Node; el lema de CDM vive dentro de PlantillaCdm.jsx
// (applyTenantHead) y se repite aca.

import { chromium } from '@playwright/test'
import { readFile, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ORIGEN = 'https://og.dico.local'
const ANCHO = 1200
const ALTO = 630
// Algunas apps (miniaturas de chat, Telegram, listas) recortan al cuadrado del centro.
const CUADRADO_X0 = (ANCHO - ALTO) / 2
const CUADRADO_X1 = CUADRADO_X0 + ALTO
const CALIDAD_JPG = 85
const TOPE_KB = 300

const RUTAS = [
  ['/fonts/', path.join(RAIZ, 'public', 'fonts')],
  ['/brand/', path.join(RAIZ, 'public', 'brand')],
  ['/styles/', path.join(RAIZ, 'src', 'styles')],
  ['/plantillas/', path.join(RAIZ, 'src', 'catalog-pro', 'plantillas')],
]

const modulo = (ruta) => import(pathToFileURL(path.join(RAIZ, ruta)).href)
const { OG_TENANTS } = await modulo('src/lib/ogTenants.js')
const { EMPRESA } = await modulo('src/catalog-pro/plantillas/gsp/contenido.js')

const ESTILO_BASE = `
  html, body { margin: 0; }
  body { width: ${ANCHO}px; height: ${ALTO}px; overflow: hidden; }
  .og { position: relative; box-sizing: border-box; width: ${ANCHO}px; height: ${ALTO}px; overflow: hidden; }
  .og *, .og *::before, .og *::after { box-sizing: border-box; }
  .og :is(h1, p, figure) { margin: 0; }
`

// ---------------------------------------------------------------------------
// GSP Tecnole: la torre del hero, el logo blanco y el h1 del sitio.
// Tokens: --g-* de gsp.css. Zona segura de 60px.
// ---------------------------------------------------------------------------
const GSP = {
  hojas: ['/styles/dico-tokens.css', '/plantillas/gsp/gsp.css'],
  caras: [
    { familia: 'Saira', peso: '600', muestra: '600 76px "Saira"' },
    { familia: 'IBM Plex Sans', peso: '400 700', muestra: '400 28px "IBM Plex Sans"' },
  ],
  logos: ['.og-logo'],
  cuadrado: ['.og-logo', '.og-texto h1', '.og-texto p'],
  formato: 'jpg',
  // La columna de texto vive en x 300-900: entra en el cuadrado central de 630px
  // (x 285-915) que algunas apps recortan. La foto se corre a la derecha y se
  // funde por la izquierda para que la torre quede fuera de la columna.
  css: `
    .og.plantilla-gsp { display: flex; flex-direction: column; justify-content: space-between; padding: 60px 300px 60px 300px; background: var(--g-tinta); }
    .og-foto { position: absolute; top: 0; left: 120px; width: 1200px; height: 100%; object-fit: cover; object-position: right center; -webkit-mask-image: linear-gradient(90deg, transparent 0, black 240px); mask-image: linear-gradient(90deg, transparent 0, black 240px); }
    .og-velo { position: absolute; inset: 0; background: linear-gradient(90deg, var(--g-tinta) 0%, color-mix(in srgb, var(--g-tinta) 80%, transparent) 55%, transparent 78%); }
    .og-logo, .og-texto { position: relative; }
    .og-logo { display: block; height: 58px; width: auto; align-self: flex-start; }
    .og-regla { width: 72px; height: 6px; margin-bottom: 28px; background: var(--g-verde); }
    .og-texto h1 { max-width: 600px; font-size: 72px; line-height: 0.98; }
    .og-texto p { margin-top: 24px; max-width: 540px; font-size: 28px; line-height: 1.35; color: var(--g-claro); }
  `,
  html: `
    <div class="og plantilla-gsp cp-root">
      <img class="og-foto" id="og-foto" src="/plantillas/gsp/assets/hero-pozo-final-16x9.webp" alt="" />
      <div class="og-velo"></div>
      <img class="og-logo" src="/plantillas/gsp/assets/gsp-logo-blanco.svg" alt="${EMPRESA.nombre}" />
      <div class="og-texto">
        <div class="og-regla"></div>
        <h1>${EMPRESA.experiencia}</h1>
        <p>${EMPRESA.rubro}</p>
      </div>
    </div>`,
}

// ---------------------------------------------------------------------------
// CDM: composicion de marca. Violeta, lima y Rubik de cdm-streaming.css, logo
// del sitio. Sin imagenes del estudio: son ideas, no fotos.
// ---------------------------------------------------------------------------
const CDM = {
  hojas: ['/styles/dico-tokens.css', '/styles/dico-fonts.css', '/plantillas/cdm/cdm-streaming.css'],
  caras: [{ familia: 'CDM Rubik', peso: '300 900', muestra: '900 64px "CDM Rubik"' }],
  logos: ['.og-logo'],
  cuadrado: ['.og-logo', '.og-lema'],
  formato: 'png',
  // Todo centrado: wordmark y badge TV enteros dentro del cuadrado central (x 285-915).
  css: `
    .og.cdm-streaming { display: flex; flex-direction: column; justify-content: center; align-items: center; padding: 60px; background: var(--cdm-streaming-violet); }
    .og.cdm-streaming .og-logo { display: block; width: 560px; height: auto; }
    .og.cdm-streaming .og-lema { margin-top: 52px; text-align: center; font-family: var(--cdm-streaming-display); font-size: 62px; font-weight: 900; letter-spacing: -.035em; line-height: 1; color: var(--cdm-streaming-white); }
    .og.cdm-streaming .og-lema span { color: var(--cdm-streaming-lime); }
  `,
  html: `
    <div class="og cdm-streaming cp-root">
      <img class="og-logo" src="/brand/cdm/logo.svg" alt="CDM TV" width="938" height="349" />
      <p class="og-lema">La isla <span>tiene tema</span></p>
    </div>`,
}

// ---------------------------------------------------------------------------
// Fundacion Ciudadanos del Mundo: logo sobre panel blanco + caracas-avila.jpg.
// La foto es CC BY-SA 3.0 (ver assets/CREDITOS.txt): la tarjeta es una
// adaptacion y lleva el credito dentro de la imagen.
// ---------------------------------------------------------------------------
const CIUDADANOS = {
  hojas: ['/styles/dico-tokens.css', '/plantillas/ciudadanos/ciudadanos.css'],
  caras: [
    { familia: 'CDM Source', peso: '600', muestra: '600 60px "CDM Source"' },
    { familia: 'CDM Source', peso: '400', muestra: '400 14px "CDM Source"' },
    { familia: 'CDM Lora', peso: '400', muestra: 'italic 400 60px "CDM Lora"' },
  ],
  logos: ['.og-logo', '.og-foto'],
  cuadrado: ['.og-panel', '.og-logo', '.og-lema'],
  formato: 'jpg',
  // Panel central de 630px (x 285-915, el cuadrado que algunas apps recortan) con
  // logo y lema; la foto queda a los costados, con el credito en la franja derecha.
  css: `
    .og.plantilla-ciudadanos { display: flex; justify-content: center; background: var(--cdm-navy); }
    .og-foto { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 30% center; }
    .og-velo { position: absolute; inset: 0; background: color-mix(in srgb, var(--cdm-navy) 38%, transparent); }
    .og-panel { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; width: 630px; height: 630px; padding: 28px 40px; background: var(--cdm-white); }
    .og-logo { display: block; height: 484px; width: auto; }
    .og.plantilla-ciudadanos .og-lema { color: var(--cdm-navy); font-size: 40px; line-height: 1.1; white-space: nowrap; }
    .og-lema em { font-weight: 400; }
    .og-credito { position: absolute; left: 927px; right: 40px; bottom: 28px; font-size: 16px; line-height: 1.35; color: var(--cdm-white); }
    .og-credito::before { content: ''; position: absolute; inset: -14px -16px -12px -12px; z-index: -1; background: color-mix(in srgb, var(--cdm-navy) 80%, transparent); }
  `,
  html: `
    <div class="og plantilla-ciudadanos cp-root">
      <img class="og-foto" src="/plantillas/ciudadanos/assets/caracas-avila.jpg" alt="" />
      <div class="og-velo"></div>
      <div class="og-panel">
        <img class="og-logo" src="/plantillas/ciudadanos/assets/logo-encuentro-oficial-vertical.svg" alt="Fundación Ciudadanos del Mundo" width="794" height="921" />
        <h1 class="og-lema">Un mundo que <em>se encuentra</em></h1>
      </div>
      <p class="og-credito">Foto: Flauta, CC BY-SA 3.0, Wikimedia Commons</p>
    </div>`,
}

const TARJETAS = { gsptecnole: GSP, cdm: CDM, ciudadanosdelmundo: CIUDADANOS }

const paginaHtml = (t) => `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  ${t.hojas.map((h) => `<link rel="stylesheet" href="${h}" />`).join('\n  ')}
  <style>${ESTILO_BASE}${t.css}</style>
</head>
<body>${t.html}</body>
</html>`

function servidor(htmlPagina) {
  return async (route) => {
    const url = new URL(route.request().url())
    if (url.pathname === '/' || url.pathname === '/og.html') {
      return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: htmlPagina })
    }
    const ruta = RUTAS.find(([prefijo]) => url.pathname.startsWith(prefijo))
    if (!ruta) return route.fulfill({ status: 404, body: 'no servido' })
    const archivo = path.join(ruta[1], decodeURIComponent(url.pathname.slice(ruta[0].length)))
    if (!archivo.startsWith(ruta[1] + path.sep)) return route.fulfill({ status: 403, body: 'fuera de raiz' })
    try {
      await stat(archivo)
      return await route.fulfill({ status: 200, path: archivo })
    } catch {
      return route.fulfill({ status: 404, body: 'no existe' })
    }
  }
}

// Mide el archivo escrito leyendo su cabecera (PNG: IHDR; JPG: marcador SOF).
function medidas(buf) {
  if (buf.readUInt32BE(0) === 0x89504e47) return { ancho: buf.readUInt32BE(16), alto: buf.readUInt32BE(20) }
  let i = 2
  while (i < buf.length) {
    const marcador = buf[i + 1]
    const largo = buf.readUInt16BE(i + 2)
    if (marcador >= 0xc0 && marcador <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marcador)) {
      return { alto: buf.readUInt16BE(i + 5), ancho: buf.readUInt16BE(i + 7) }
    }
    i += 2 + largo
  }
  throw new Error('JPG sin SOF')
}

async function tarjeta(navegador, slug) {
  const t = TARJETAS[slug]
  const entrada = OG_TENANTS[slug]
  const salida = path.join(RAIZ, 'public', 'brand', 'og', entrada.archivo)
  if (!entrada.archivo.endsWith(`.${t.formato}`)) throw new Error(`${slug}: el mapa dice ${entrada.archivo} y el script genera .${t.formato}`)

  const pagina = await navegador.newPage({ viewport: { width: ANCHO, height: ALTO }, deviceScaleFactor: 1 })
  try {
    const fallidos = []
    pagina.on('requestfailed', (r) => fallidos.push(r.url()))
    pagina.on('response', (r) => { if (r.status() >= 400) fallidos.push(`${r.status()} ${r.url()}`) })
    await pagina.route(`${ORIGEN}/**`, servidor(paginaHtml(t)))
    await pagina.goto(`${ORIGEN}/og.html`, { waitUntil: 'networkidle' })

    // Carga cada cara con su texto y despues mira el estado de cada FontFace:
    // document.fonts.check() da true aunque ninguna cara coincida.
    const estado = await pagina.evaluate(async ({ caras, logos, cuadrado = [] }) => {
      const d = globalThis.document
      const texto = 'Más de 20 años de experiencia La isla tiene tema Un mundo que se encuentra'
      for (const c of caras) await d.fonts.load(c.muestra, texto)
      await d.fonts.ready
      // Panel con el fondo exacto del PNG del logo (pixel de la esquina), para que no se vea el borde.
      const panel = d.querySelector('[data-fondo-logo]')
      if (panel) {
        const im = panel.querySelector('img')
        const lienzo = d.createElement('canvas')
        lienzo.width = im.naturalWidth
        lienzo.height = im.naturalHeight
        const ctx = lienzo.getContext('2d')
        ctx.drawImage(im, 0, 0)
        const [r, g, b] = ctx.getImageData(3, 3, 1, 1).data
        panel.style.background = `rgb(${r} ${g} ${b})`
      }
      // Cajas de lo esencial (texto: el rango de su contenido, no el bloque): tienen que
      // caber en el cuadrado central de 630px que algunas apps recortan.
      const cajas = cuadrado.map((sel) => {
        const el = d.querySelector(sel)
        let r
        if (el.tagName === 'IMG' || el.classList.contains('og-panel')) r = el.getBoundingClientRect()
        else {
          const rango = d.createRange()
          rango.selectNodeContents(el)
          r = rango.getBoundingClientRect()
        }
        return { sel, izq: Math.round(r.left), der: Math.round(r.right) }
      })
      const imagenes = logos.map((sel) => {
        const img = d.querySelector(sel)
        return { sel, ok: Boolean(img && img.complete && img.naturalWidth > 0), w: img?.naturalWidth, h: img?.naturalHeight }
      })
      const foto = d.querySelector('.og-foto')
      return {
        todas: [...d.fonts].map((f) => ({ familia: f.family.replace(/["']/g, ''), peso: f.weight, estado: f.status })),
        imagenes,
        cajas,
        foto: foto ? { natural: [foto.naturalWidth, foto.naturalHeight], mostrada: [foto.getBoundingClientRect().width, foto.getBoundingClientRect().height] } : null,
        desborde: d.documentElement.scrollWidth > globalThis.innerWidth || d.documentElement.scrollHeight > globalThis.innerHeight,
      }
    }, t)

    const faltan = t.caras.filter((c) => !estado.todas.some((f) => f.familia === c.familia && f.peso === c.peso && f.estado === 'loaded'))
    if (fallidos.length) throw new Error(`${slug}: recursos que no cargaron:\n  ${fallidos.join('\n  ')}`)
    if (faltan.length) throw new Error(`${slug}: fuente sin cargar: ${faltan.map((c) => `${c.familia} ${c.peso}`).join(', ')}\n${JSON.stringify(estado.todas, null, 2)}`)
    if (estado.imagenes.some((i) => !i.ok)) throw new Error(`${slug}: una imagen no cargo: ${JSON.stringify(estado.imagenes)}`)
    if (estado.desborde) throw new Error(`${slug}: el contenido se sale de ${ANCHO}x${ALTO}.`)
    const fuera = estado.cajas.filter((c) => c.izq < CUADRADO_X0 || c.der > CUADRADO_X1)
    if (fuera.length) throw new Error(`${slug}: sale del cuadrado central (x ${CUADRADO_X0}-${CUADRADO_X1}): ${JSON.stringify(fuera)}`)

    const opciones = { clip: { x: 0, y: 0, width: ANCHO, height: ALTO } }
    const img = await pagina.screenshot(t.formato === 'jpg' ? { ...opciones, type: 'jpeg', quality: CALIDAD_JPG } : { ...opciones, type: 'png' })
    await writeFile(salida, img)
    const { size } = await stat(salida)
    const { ancho, alto } = medidas(await readFile(salida))
    const foto = estado.foto ? ` foto ${estado.foto.natural.join('x')} -> ${estado.foto.mostrada.map(Math.round).join('x')}` : ''
    console.log(`OK ${path.relative(RAIZ, salida)} ${ancho}x${alto} ${(size / 1024).toFixed(1)} KB${foto}`)
    if (size > TOPE_KB * 1024) throw new Error(`${slug}: pesa mas de ${TOPE_KB} KB; WhatsApp la puede descartar.`)
    if (ancho !== ANCHO || alto !== ALTO) throw new Error(`${slug}: mide ${ancho}x${alto}.`)
  } finally {
    await pagina.close()
  }
}

// Icono de GSP: el emblema del logo (todo lo que queda a la izquierda del
// texto) sobre un cuadrado blanco de esquinas redondeadas. Fondo claro porque
// el emblema es oscuro y en una pestania oscura se perderia sobre transparente.
async function iconoGsp(navegador) {
  const logo = await readFile(path.join(RAIZ, 'src', 'catalog-pro', 'plantillas', 'gsp', 'assets', 'gsp-logo-principal.svg'), 'utf8')
  const emblema = [...logo.matchAll(/<(path|polygon) class="cls-([14])"[^>]*\/>/g)]
    .map((m) => m[0])
    .filter((el) => Number(/(?:d="M|points=")(-?[\d.]+)/.exec(el)?.[1]) < 360)
  if (emblema.length !== 7) throw new Error(`Emblema GSP: se esperaban 7 formas y hay ${emblema.length}`)
  const colores = Object.fromEntries(['1', '4'].map((n) => [n, new RegExp(`\\.cls-${n}[^{]*\\{[^}]*fill:\\s*([^;]+);`).exec(logo)?.[1]]))
  if (!colores['1'] || !colores['4']) throw new Error('No se encontraron los colores del emblema')

  const pagina = await navegador.newPage({ viewport: { width: 512, height: 512 } })
  try {
    await pagina.setContent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="183 418 640 164"><g id="e">${emblema.join('')}</g></svg>`)
    const caja = await pagina.evaluate(() => {
      const b = globalThis.document.getElementById('e').getBBox()
      return { x: b.x, y: b.y, w: b.width, h: b.height }
    })
    const lado = Math.max(caja.w, caja.h) / 0.72
    const x = caja.x + caja.w / 2 - lado / 2
    const y = caja.y + caja.h / 2 - lado / 2
    const r = (n) => n.toFixed(2)
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${r(x)} ${r(y)} ${r(lado)} ${r(lado)}">\n`
      + `  <title>GSP Tecnole</title>\n`
      + `  <style>.a{fill:${colores['1']}}.b{fill:${colores['4']}}</style>\n`
      + `  <rect x="${r(x)}" y="${r(y)}" width="${r(lado)}" height="${r(lado)}" rx="${r(lado * 0.2)}" fill="white"/>\n`
      + `  ${emblema.join('\n  ').replace(/class="cls-1"/g, 'class="a"').replace(/class="cls-4"/g, 'class="b"')}\n`
      + `</svg>\n`
    const dir = path.join(RAIZ, 'public', 'brand', 'gsp')
    await writeFile(path.join(dir, 'icono.svg'), svg)

    await pagina.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:512px;height:512px}</style>${svg}`)
    const png = await pagina.screenshot({ type: 'png', omitBackground: true, clip: { x: 0, y: 0, width: 512, height: 512 } })
    await writeFile(path.join(dir, 'icono-512.png'), png)
    const { size } = await stat(path.join(dir, 'icono-512.png'))
    console.log(`OK public/brand/gsp/icono.svg y icono-512.png ${(size / 1024).toFixed(1)} KB`)
  } finally {
    await pagina.close()
  }
}

async function main() {
  const faltantes = Object.keys(OG_TENANTS).filter((s) => !TARJETAS[s])
  if (faltantes.length) throw new Error(`Sin diseno en el script para: ${faltantes.join(', ')}`)
  const argumentos = process.argv.slice(2)
  if (argumentos.length > 1 || (argumentos.length && !/^--tenant=[a-z0-9-]+$/.test(argumentos[0]))) throw new Error('Uso: generar-og-tenants.mjs [--tenant=slug]')
  const filtro = argumentos[0]?.slice('--tenant='.length)
  if (filtro && !Object.hasOwn(TARJETAS, filtro)) throw new Error(`Tenant desconocido: ${filtro}`)
  const slugs = filtro ? [filtro] : Object.keys(TARJETAS)
  const navegador = await chromium.launch(process.env.OG_BROWSER_CHANNEL ? { channel: process.env.OG_BROWSER_CHANNEL } : {})
  try {
    for (const slug of slugs) await tarjeta(navegador, slug)
    if (slugs.includes('gsptecnole')) await iconoGsp(navegador)
  } finally {
    await navegador.close()
  }
}

main().catch((err) => {
  console.error(err.message || err)
  process.exit(1)
})
