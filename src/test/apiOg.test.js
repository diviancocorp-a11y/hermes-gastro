import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import handler from '../../api/og.js';

// api/og.js con get_tenant_brand simulado: lo que ve el bot de WhatsApp por sitio.
async function pedir(host, brand, { falla = false } = {}) {
  const fetchMock = vi.fn(async () => {
    if (falla) throw new Error('red caida');
    return { ok: true, json: async () => brand };
  });
  vi.stubGlobal('fetch', fetchMock);
  let html = '';
  const res = { setHeader: vi.fn(), status: () => ({ send: (h) => { html = h; } }) };
  await handler({ headers: { host } }, res);
  pedir.fetch = fetchMock;
  return html;
}

const og = (html, propiedad) => [...html.matchAll(new RegExp(`<meta (?:property|name)="${propiedad}" content="([^"]*)"`, 'g'))].map((m) => m[1]);

beforeEach(() => {
  process.env.VITE_SUPABASE_URL = 'https://supabase.test';
  process.env.VITE_SUPABASE_ANON_KEY = 'anon';
});
afterEach(() => { vi.unstubAllGlobals(); });

describe('api/og', () => {
  it('la landing sigue con la tarjeta de Dico, sus medidas y su alt', async () => {
    const html = await pedir('dico.grupodivianco.com', null);
    expect(og(html, 'og:image')).toEqual(['https://dico.grupodivianco.com/brand/og/dico.png?v=2']);
    expect(og(html, 'og:url')).toEqual(['https://dico.grupodivianco.com/']);
    expect(og(html, 'og:image:width')).toEqual(['1200']);
    expect(og(html, 'og:image:height')).toEqual(['630']);
    expect(og(html, 'og:image:alt')).toEqual(['Dico: tu tiempo vuelve a ser tuyo']);
    expect(og(html, 'twitter:image:alt')).toEqual(['Dico: tu tiempo vuelve a ser tuyo']);
    expect(og(html, 'twitter:card')).toEqual(['summary_large_image']);
  });

  it('gsptecnole sin logo ni portada usa su tarjeta, versionada y con medidas', async () => {
    const html = await pedir('gsptecnole.divianco.app', { name: 'GSP Tecnole', slogan: 'Lema GSP', logo_url: null, cover_url: null });
    expect(og(html, 'og:title')).toEqual(['GSP Tecnole']);
    expect(og(html, 'og:image')).toEqual(['https://gsptecnole.divianco.app/brand/og/gsptecnole.jpg?v=2']);
    expect(og(html, 'og:image:width')).toEqual(['1200']);
    expect(og(html, 'og:image:height')).toEqual(['630']);
    expect(og(html, 'og:image:alt')[0]).toMatch(/GSP Tecnole/);
    expect(og(html, 'twitter:image:alt')[0]).toMatch(/GSP Tecnole/);
    expect(og(html, 'twitter:card')).toEqual(['summary_large_image']);
  });

  it('cdm con logo SVG usa su tarjeta y el SVG no aparece en ningun meta', async () => {
    const html = await pedir('cdm.divianco.app', { name: 'CDM', logo_url: 'https://cdm.divianco.app/brand/cdm/logo.svg' });
    expect(og(html, 'og:image')).toEqual(['https://cdm.divianco.app/brand/og/cdm.png?v=3']);
    expect(html).not.toContain('.svg');
  });

  it('ciudadanosdelmundo usa su tarjeta', async () => {
    const html = await pedir('ciudadanosdelmundo.divianco.app', { name: 'Fundación Ciudadanos del Mundo' });
    expect(og(html, 'og:image')).toEqual(['https://ciudadanosdelmundo.divianco.app/brand/og/ciudadanosdelmundo.jpg?v=7']);
  });

  it('un tenant sin tarjeta, con logo SVG y sin portada, no manda imagen', async () => {
    const html = await pedir('otro.divianco.app', { name: 'Otro', logo_url: 'https://x.test/logo.svg?v=3' });
    expect(og(html, 'og:image')).toEqual([]);
    expect(og(html, 'twitter:image')).toEqual([]);
    expect(og(html, 'twitter:card')).toEqual(['summary']);
  });

  it('un tenant sin tarjeta con portada .jpg usa esa imagen, sin medidas', async () => {
    const html = await pedir('otro.divianco.app', { name: 'Otro', cover_url: 'https://x.test/portada.jpg', logo_url: 'https://x.test/logo.svg' });
    expect(og(html, 'og:image')).toEqual(['https://x.test/portada.jpg']);
    expect(og(html, 'og:image:width')).toEqual([]);
    expect(og(html, 'og:image:alt')).toEqual([]);
  });

  it('si get_tenant_brand falla: marca generica de Dico y ninguna tarjeta de tenant', async () => {
    const html = await pedir('gsptecnole.divianco.app', {}, { falla: true });
    expect(og(html, 'og:title')[0]).toMatch(/Dico/);
    expect(og(html, 'og:image')).toEqual([]);
    expect(og(html, 'twitter:card')).toEqual(['summary']);
  });

  it('si get_tenant_brand no trae name tampoco manda la tarjeta del tenant', async () => {
    const html = await pedir('gsptecnole.divianco.app', {});
    expect(og(html, 'og:image')).toEqual([]);
  });

  it('pide la marca con get_tenant_brand y el slug', async () => {
    await pedir('cdm.divianco.app', { name: 'CDM' });
    const [url, init] = pedir.fetch.mock.calls[0];
    expect(url).toBe('https://supabase.test/rest/v1/rpc/get_tenant_brand');
    expect(init.body).toBe('{"p_slug":"cdm"}');
  });

  it('og_image_url gana sobre la tarjeta y la portada, sin medidas ni alt', async () => {
    const html = await pedir('gsptecnole.divianco.app', { name: 'GSP Tecnole', og_image_url: 'https://x.test/og.jpg', cover_url: 'https://x.test/portada.jpg' });
    expect(og(html, 'og:image')).toEqual(['https://x.test/og.jpg']);
    expect(og(html, 'twitter:image')).toEqual(['https://x.test/og.jpg']);
    expect(og(html, 'og:image:width')).toEqual([]);
    expect(og(html, 'og:image:height')).toEqual([]);
    expect(og(html, 'og:image:alt')).toEqual([]);
  });

  it('og_image_url SVG salta a la tarjeta del tenant', async () => {
    const html = await pedir('cdm.divianco.app', { name: 'CDM', og_image_url: 'https://x.test/og.svg' });
    expect(og(html, 'og:image')).toEqual(['https://cdm.divianco.app/brand/og/cdm.png?v=3']);
    expect(og(html, 'og:image:width')).toEqual(['1200']);
    expect(html).not.toContain('.svg');
  });

  it('og_image_url SVG en un tenant sin tarjeta salta a la portada', async () => {
    const html = await pedir('otro.divianco.app', { name: 'Otro', og_image_url: 'https://x.test/og.svg', cover_url: 'https://x.test/portada.jpg' });
    expect(og(html, 'og:image')).toEqual(['https://x.test/portada.jpg']);
  });

  it.each([['caida', {}, { falla: true }], ['sin marca', null, {}]])('cdm conserva su identidad con la base %s', async (_caso, brand, opciones) => {
    const html = await pedir('cdm.divianco.app', brand, opciones);
    expect(og(html, 'og:title')).toEqual(['CDM TV']);
    expect(og(html, 'og:image')).toEqual(['https://cdm.divianco.app/brand/og/cdm.png?v=3']);
    expect(og(html, 'twitter:card')).toEqual(['summary_large_image']);
    expect(html).not.toMatch(/Dico|pedido/);
  });

  it('si get_tenant_brand devuelve null queda la marca de Dico sin imagen de tenant', async () => {
    const html = await pedir('gsptecnole.divianco.app', null);
    expect(og(html, 'og:title')[0]).toMatch(/Dico/);
    expect(og(html, 'og:image')).toEqual([]);
    expect(og(html, 'twitter:card')).toEqual(['summary']);
  });

  it('escapa el nombre del negocio', async () => {
    const html = await pedir('otro.divianco.app', { name: 'A"<b>&Co' });
    expect(og(html, 'og:title')).toEqual(['A&quot;&lt;b&gt;&amp;Co']);
    expect(html).not.toContain('<b>');
  });
});
