// El worker de subida a R2 (platform/workers/dico-upload) es la unica puerta
// de escritura de fotos y musica: estas pruebas fijan que no deja pasar a
// nadie sin sesion, a nadie de otro negocio, ni archivos pesados o disfrazados.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import worker, { contenidoCoincide, MAX_IMAGEN } from '../../platform/workers/dico-upload/worker.js';

const TENANT = '11111111-1111-1111-1111-111111111111';
const USER = '22222222-2222-2222-2222-222222222222';
const JPG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);

let env, miembro;
beforeEach(() => {
  miembro = true;
  env = {
    SUPABASE_URL: 'https://sb.test', SUPABASE_KEY: 'pk', PUBLIC_URL: 'https://media.test',
    MEDIA: { put: vi.fn(async () => ({})) },
  };
  vi.stubGlobal('fetch', vi.fn(async (url) => {
    if (String(url).includes('/auth/v1/user')) return new Response(JSON.stringify({ id: USER }), { status: 200 });
    if (String(url).includes('/rest/v1/tenant_members')) return new Response(JSON.stringify(miembro ? [{ tenant_id: TENANT }] : []), { status: 200 });
    return new Response('?', { status: 404 });
  }));
});
afterEach(() => vi.unstubAllGlobals());

function pedido({ body = JPG, tipo = 'image/jpeg', ext = 'jpg', token = 'tok', tenant = TENANT } = {}) {
  const headers = { 'Content-Type': tipo };
  if (token) headers.Authorization = `Bearer ${token}`;
  return new Request(`https://up.test/subir?tenant=${tenant}&tipo=producto&ext=${ext}`, { method: 'POST', headers, body });
}

describe('dico-upload', () => {
  it('reconoce el archivo por sus bytes', () => {
    expect(contenidoCoincide('image/jpeg', JPG)).toBe(true);
    expect(contenidoCoincide('image/png', JPG)).toBe(false);
  });

  it('un miembro sube y recibe la URL publica dentro de la carpeta del tenant', async () => {
    const r = await worker.fetch(pedido(), env);
    expect(r.status).toBe(200);
    const { url, clave } = await r.json();
    expect(clave.startsWith(`${TENANT}/producto-`)).toBe(true);
    expect(url).toBe(`https://media.test/${clave}`);
    expect(env.MEDIA.put).toHaveBeenCalledTimes(1);
  });

  it('sin sesion, 401; de otro negocio, 403; en ninguno se escribe', async () => {
    expect((await worker.fetch(pedido({ token: null }), env)).status).toBe(401);
    miembro = false;
    expect((await worker.fetch(pedido(), env)).status).toBe(403);
    expect(env.MEDIA.put).not.toHaveBeenCalled();
  });

  it('una imagen de mas de 1 MB se rechaza', async () => {
    const grande = new Uint8Array(MAX_IMAGEN + 1); grande.set(JPG);
    expect((await worker.fetch(pedido({ body: grande }), env)).status).toBe(413);
    expect(env.MEDIA.put).not.toHaveBeenCalled();
  });

  it('un archivo disfrazado (dice jpg pero no lo es) se rechaza', async () => {
    const r = await worker.fetch(pedido({ body: new TextEncoder().encode('hola, no soy una foto') }), env);
    expect(r.status).toBe(415);
  });

  it('tenant mal formado o tipo no permitido, sin tocar Supabase', async () => {
    expect((await worker.fetch(pedido({ tenant: '../otro' }), env)).status).toBe(400);
    expect((await worker.fetch(pedido({ tipo: 'text/html', ext: 'html' }), env)).status).toBe(415);
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('dico-upload /comprobante', () => {
  const ORDER = '33333333-3333-3333-3333-333333333333';
  let reserva;
  beforeEach(() => {
    reserva = `${TENANT}/${ORDER}-1.jpg`;
    env.COMPROBANTES = { put: vi.fn(async () => ({})), get: vi.fn(async () => ({ body: 'x', httpMetadata: { contentType: 'image/jpeg' } })) };
    vi.stubGlobal('fetch', vi.fn(async (url) => {
      const u = String(url);
      if (u.includes('/rpc/reservar_comprobante')) return new Response(JSON.stringify(reserva), { status: 200 });
      if (u.includes('/auth/v1/user')) return new Response(JSON.stringify({ id: USER }), { status: 200 });
      if (u.includes('/rest/v1/orders')) return new Response(JSON.stringify(miembro ? [{ receipt_key: reserva }] : []), { status: 200 });
      return new Response('?', { status: 404 });
    }));
  });
  const subir = (body = JPG, tipo = 'image/jpeg') => worker.fetch(new Request(`https://up.test/comprobante?order=${ORDER}`, { method: 'POST', headers: { 'Content-Type': tipo }, body }), env);
  const ver = (token = 'tok') => worker.fetch(new Request(`https://up.test/comprobante?order=${ORDER}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} }), env);

  it('el invitado sube su comprobante donde dice la base, en el bucket privado', async () => {
    const r = await subir();
    expect(r.status).toBe(200);
    expect(env.COMPROBANTES.put).toHaveBeenCalledWith(reserva, expect.any(Uint8Array), expect.anything());
    expect(env.MEDIA.put).not.toHaveBeenCalled();
  });

  it('si la base dice que no corresponde (viejo, efectivo, ya tiene), 409 y no se guarda', async () => {
    reserva = null;
    expect((await subir()).status).toBe(409);
    expect(env.COMPROBANTES.put).not.toHaveBeenCalled();
  });

  it('acepta PDF de verdad y rechaza lo disfrazado', async () => {
    expect((await subir(new TextEncoder().encode('%PDF-1.7 x'), 'application/pdf')).status).toBe(200);
    expect((await subir(new TextEncoder().encode('hola'), 'application/pdf')).status).toBe(415);
  });

  it('verlo pide sesion y ser del negocio', async () => {
    expect((await ver(null)).status).toBe(401);
    miembro = false;
    expect((await ver()).status).toBe(404);
    miembro = true;
    const r = await ver();
    expect(r.status).toBe(200);
    expect(r.headers.get('Cache-Control')).toBe('private, no-store');
  });
});
