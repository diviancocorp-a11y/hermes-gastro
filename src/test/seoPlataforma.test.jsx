// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { crearHtmlPlataforma, plataformaSeoPlugin, FUENTES_PRIMER_PANTALLAZO } from '../../scripts/seo-platform.mjs';
import { SEO_PLATAFORMA } from '../lib/seoPlataforma';
import { supabase as datosProhibidos } from '../seo/sinDatosVisitante';

const base = `<!doctype html><html lang="es"><head><title>Dico</title><meta name="description" content="Base"><meta property="og:title" content="Base"><meta property="og:description" content="Base"></head><body><script>/* tema por host */</script><div id="root"><div>Abriendo la tienda</div><style>/* loader */</style></div><script type="module" src="/assets/app.js"></script></body></html>`;
const contenido = '<main><h1 class="pl-h1"><span>¿Qué puede hacer</span> <span>Dico por vos?</span></h1><h2>Tu rubro, tu forma de trabajar.</h2><a href="/registro">Registrá tu negocio</a></main>';

describe('SEO de la plataforma sin mezclar tenants', () => {
  it('impide consultas a datos durante el prerender', () => {
    expect(() => datosProhibidos.functions).toThrow('no puede consultar datos');
  });
  it('entrega texto real, canonical, datos validos y el mismo arranque interactivo', () => {
    const html = crearHtmlPlataforma(base, contenido);
    expect(html).toContain(contenido);
    expect(html).not.toContain('Abriendo la tienda');
    expect(html).toContain('<script>/* tema por host */</script>');
    expect(html).toContain('<script type="module" src="/assets/app.js"></script>');
    expect(html).toContain(`<link rel="canonical" href="${SEO_PLATAFORMA.url}">`);
    expect(html).toContain('index,follow,max-image-preview:large');
    expect(html).toContain('name="twitter:card" content="summary_large_image"');
    const datos = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
    expect(datos['@graph'].map(nodo => nodo['@type'])).toEqual(['Organization', 'WebSite', 'SoftwareApplication']);
    expect(JSON.stringify(datos)).not.toMatch(/Restaurant|aggregateRating|reviewCount/);
  });
  it('solo la landing (dico.grupodivianco.com) sirve el HTML prerenderizado, sin discriminar bots', () => {
    const config = JSON.parse(readFileSync(new URL('../../vercel.json', import.meta.url)));
    const regla = config.rewrites.find(r => r.destination === '/plataforma.html');
    expect(regla.source).toBe('/');
    expect(regla.has).toEqual([{ type: 'host', value: 'dico.grupodivianco.com' }]);
    expect(config.rewrites.at(-1).destination).toBe('/app.html');
    // La raiz de divianco.app queda libre: redirige a la landing, temporal (307)
    // para poder darle otro uso sin que los navegadores lo recuerden.
    for (const host of ['divianco.app', 'www.divianco.app']) {
      expect(config.redirects).toContainEqual({ source: '/', has: [{ type: 'host', value: host }], destination: 'https://dico.grupodivianco.com/', permanent: false });
    }
    // En el host de la landing, toda ruta de la app vuelve a divianco.app.
    const vuelta = config.redirects.find(r => r.has?.[0]?.value === 'dico.grupodivianco.com');
    expect(vuelta.destination).toBe('https://divianco.app/$1');
    const re = new RegExp(`^${vuelta.source}$`);
    for (const ruta of ['/entrar', '/registro', '/admin', '/diagnostico']) expect(re.test(ruta)).toBe(true);
    for (const ruta of ['/', '/terminos', '/privacidad', '/assets/x.js', '/brand/og/dico.png', '/api/og']) expect(re.test(ruta)).toBe(false);
    expect(JSON.stringify(regla)).not.toMatch(/user-agent|Googlebot/);
  });
  it('no genera la landing para el fixture de otro cliente', async () => {
    const emitFile = vi.fn();
    await plataformaSeoPlugin({ client: 'dico-qa-lite', buildId: 'abc12345' }).generateBundle.call({ emitFile }, {}, {});
    expect(emitFile).not.toHaveBeenCalled();
  });
  it('el preview conserva el fallback de navegacion del shell renombrado', () => {
    const use = vi.fn();
    plataformaSeoPlugin({ client: 'edificio' }).configurePreviewServer({ middlewares: { use } });
    const handler = use.mock.calls[0][0];
    const next = vi.fn();
    const req = { url: '/admin', headers: { accept: 'text/html' } };
    handler(req, {}, next);
    expect(req.url).toBe('/app.html');
    const asset = { url: '/assets/app.js', headers: { accept: '*/*' } };
    handler(asset, {}, next);
    expect(asset.url).toBe('/assets/app.js');
    expect(next).toHaveBeenCalledTimes(2);
  });
  it('el HTML de la plataforma no pide fuentes a Google y precarga las propias del primer pantallazo', () => {
    const shell = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
    // El shell de los tenants (app.html) conserva las suyas: las usa el catálogo.
    expect(shell).not.toMatch(/Instrument\+Serif|DM\+Sans|JetBrains\+Mono/);
    expect(shell).toMatch(/fonts\.googleapis\.com\/css2\?family=Inter/);
    const html = crearHtmlPlataforma(shell, contenido);
    expect(() => crearHtmlPlataforma(shell, '<h1><span></span></h1>')).toThrow('Falta la landing prerenderizada');
    expect(html).not.toMatch(/fonts\.googleapis|fonts\.gstatic/);
    expect(html).not.toMatch(/<noscript>\s*<\/noscript>/);
    expect(FUENTES_PRIMER_PANTALLAZO).toHaveLength(2);
    for (const href of FUENTES_PRIMER_PANTALLAZO) {
      expect(html).toContain(`<link rel="preload" href="${href}" as="font" type="font/woff2" crossorigin>`);
      expect(existsSync(new URL(`../../public${href}`, import.meta.url))).toBe(true);
    }
    // Las precargas apuntan a las mismas URLs que declara el @font-face.
    const fuentes = readFileSync(new URL('../styles/dico-fonts.css', import.meta.url), 'utf8');
    for (const href of FUENTES_PRIMER_PANTALLAZO) expect(fuentes).toContain(`url('${href}')`);
  });
  it('el CSS del catalogo no arrastra fuentes de Google al bundle que baja la landing', () => {
    const tokens = readFileSync(new URL('../catalog-pro/tokens.css', import.meta.url), 'utf8');
    expect(tokens).not.toMatch(/@import[^;]*fonts\.googleapis/);
  });
  it('permite descubrir la home pero no anuncia formularios como paginas indexables', () => {
    const robots = readFileSync(new URL('../../public/robots.txt', import.meta.url), 'utf8');
    const sitemap = readFileSync(new URL('../../public/sitemap.xml', import.meta.url), 'utf8');
    expect(robots).toContain('Allow: /');
    expect(robots).toContain('Sitemap: https://dico.grupodivianco.com/sitemap.xml');
    expect(sitemap).toContain('<loc>https://dico.grupodivianco.com/</loc>');
    expect(sitemap).not.toMatch(/registro|consola|entrar/);
  });
});
