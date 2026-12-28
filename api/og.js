// api/og.js — og: tags por tenant, solo para bots de vista previa.
//
// El index.html del build lleva los meta del CLIENT horneado: compartir
// cualquier tenant por WhatsApp mostraba la marca equivocada. Renderizar el
// head por tenant para TODOS los visitantes exigiria SSR; pero el unico que
// lee og: sin ejecutar JS es el bot de la vista previa. Asi que vercel.json
// rutea aca SOLO a esos bots (match por User-Agent) y los humanos siguen
// recibiendo la SPA estatica de siempre.
//
// Googlebot NO esta en la lista a proposito: ejecuta JS y servirle una
// pagina distinta que a los humanos es cloaking.
//
// Mismo patron que api/manifest.js: slug por Host, get_tenant_brand con la
// anon key (solo la marca, no el catalogo entero), y ante cualquier falla una respuesta generica de Dico — una vista
// previa de mas vale mas que un 500.

import { SEO_PLATAFORMA } from '../src/lib/seoPlataforma.js';
import { OG_TENANTS, OG_ANCHO, OG_ALTO } from '../src/lib/ogTenants.js';

const PLATFORM_ROOTS = ['divianco.app'];
// Version de public/brand/og/dico.png (la genera scripts/generar-og-landing.mjs).
const OG_VERSION = 2;

function slugFromHost(host) {
  const h = String(host || '').toLowerCase().replace(/:\d+$/, '');
  for (const root of PLATFORM_ROOTS) {
    if (h === root || h === `www.${root}`) return null;
    if (h.endsWith(`.${root}`)) {
      const prefix = h.slice(0, -(root.length + 1));
      if (!prefix.includes('.') && prefix !== 'www') return prefix;
    }
  }
  return null;
}

// Los crawlers de vista previa (WhatsApp, Facebook) no muestran SVG.
function esSvg(url) {
  const u = String(url || '').trim().toLowerCase();
  return u.startsWith('data:image/svg') || /\.svg$/.test(u.split(/[?#]/)[0]);
}

function esc(s) {
  return String(s || '').replace(/[<>&"]/g, (c) => (
    { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]
  ));
}

export default async function handler(req, res) {
  const host = req.headers.host || 'divianco.app';
  const slug = slugFromHost(host);

  // Sin tenant (raiz): la marca de la plataforma.
  // Igual que el titulo y la descripcion de la landing (PlatformLanding.jsx):
  // nada que el producto no haga hoy.
  let title = SEO_PLATAFORMA.titulo;
  let description = SEO_PLATAFORMA.descripcion;
  // La imagen de la raiz la genera scripts/generar-og-landing.mjs. Medidas
  // fijas: con width/height declarados WhatsApp la muestra grande al primer
  // envio, sin esperar a bajarla para saber el tamano.
  // URL fija y versionada: los previews *.vercel.app tienen proteccion y el
  // bot recibiria 401, y WhatsApp cachea por URL (subir la version al
  // regenerarla).
  let image = slug ? null : `https://dico.grupodivianco.com/brand/og/dico.png?v=${OG_VERSION}`;
  let imageAlt = slug ? '' : 'Dico: tu tiempo vuelve a ser tuyo';
  let imageSize = !slug;
  let color = '#0f0e0d';

  if (slug) {
    let brand = null;
    try {
      const base = process.env.VITE_SUPABASE_URL;
      const key = process.env.VITE_SUPABASE_ANON_KEY;
      const r = await fetch(`${base}/rest/v1/rpc/get_tenant_brand`, {
        method: 'POST',
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ p_slug: slug }),
        // Una base colgada no puede dejar al bot sin respuesta.
        signal: AbortSignal.timeout(2500),
      });
      if (r.ok) brand = await r.json();
    } catch {
      // Sin base: respaldo del sitio o marca generica.
    }
    if (!brand?.name) brand = OG_TENANTS[slug]?.respaldo;
    if (brand?.name) {
      title = brand.name;
      description = brand.slogan || `Mirá el catálogo de ${brand.name} y hacé tu pedido online.`;
      // Orden de la imagen, nunca un SVG (esSvg salta a la siguiente):
      // 1) la que el dueno eligio en Personalizacion (og_image_url),
      // 2) la tarjeta propia del tenant (public/brand/og/, ver ogTenants.js),
      // 3) su portada, 4) su logo. Solo con el tenant resuelto: la tarjeta
      // de un tenant no se mezcla con el titulo de Dico. Medidas y alt solo
      // para la tarjeta: de las URLs del dueno no sabemos el tamano.
      const tarjeta = OG_TENANTS[slug];
      if (brand.og_image_url && !esSvg(brand.og_image_url)) {
        image = brand.og_image_url;
      } else if (tarjeta) {
        image = `https://${host}/brand/og/${tarjeta.archivo}?v=${tarjeta.version}`;
        imageAlt = tarjeta.alt;
        imageSize = true;
      } else {
        image = [brand.cover_url, brand.logo_url].find((u) => u && !esSvg(u)) || null;
      }
      color = brand.logo_color || color;
    }
  }

  const url = `https://${host}/`;
  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="${esc(color)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(title)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url)}">
${image ? `<meta property="og:image" content="${esc(image)}">` : ''}
${image && imageSize ? `<meta property="og:image:width" content="${OG_ANCHO}">\n<meta property="og:image:height" content="${OG_ALTO}">` : ''}
${image && imageAlt ? `<meta property="og:image:alt" content="${esc(imageAlt)}">` : ''}
<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
${image ? `<meta name="twitter:image" content="${esc(image)}">` : ''}
${image && imageAlt ? `<meta name="twitter:image:alt" content="${esc(imageAlt)}">` : ''}
</head>
<body>
<h1>${esc(title)}</h1>
<p>${esc(description)}</p>
<a href="${esc(url)}">${esc(url)}</a>
</body>
</html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  // Igual que el manifest: 5 min fresco, un dia stale mientras revalida.
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300, stale-while-revalidate=86400');
  res.status(200).send(html);
}
