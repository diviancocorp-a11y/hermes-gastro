import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const { mockGetSession, mockComprimir } = vi.hoisted(() => ({
  mockGetSession: vi.fn(),
  mockComprimir: vi.fn(),
}));
vi.mock('../lib/supabase', () => ({
  supabase: { auth: { getSession: mockGetSession } },
}));
vi.mock('../lib/comprimirImagen', () => ({ comprimirImagen: mockComprimir }));

import {
  uploadTenantImage, uploadTenantAudio, validarImagen, validarAudio,
  TAMANO_MAX_IMAGEN, TAMANO_MAX_AUDIO, TAMANO_MAX_ORIGINAL, URL_SUBIDA,
} from '../services/platformStorage';
import { MAX_AUDIO } from '../../platform/workers/dico-upload/worker.js';

const TENANT = '11111111-1111-1111-1111-111111111111';
const URL_R2 = `https://dico-media.grupodivianco.com/${TENANT}/producto-1-abc.webp`;

function archivo({ name = 'foto.jpg', type = 'image/jpeg', size = 1000 } = {}) {
  return { name, type, size };
}
function respuesta(status, cuerpo = {}) {
  return { ok: status >= 200 && status < 300, status, json: async () => cuerpo };
}

let mockFetch;
beforeEach(() => {
  vi.clearAllMocks();
  mockGetSession.mockResolvedValue({ data: { session: { access_token: 'tok' } } });
  mockComprimir.mockImplementation(async () => ({ blob: { size: 200 * 1024 }, tipo: 'image/webp', ext: 'webp' }));
  mockFetch = vi.fn(async () => respuesta(200, { url: URL_R2 }));
  vi.stubGlobal('fetch', mockFetch);
});
afterEach(() => vi.unstubAllGlobals());

describe('validarImagen', () => {
  it('acepta una foto normal, aunque venga pesada del telefono (se comprime)', () => {
    expect(validarImagen(archivo())).toBeNull();
    expect(validarImagen(archivo({ size: 8 * 1024 * 1024 }))).toBeNull();
  });

  it('rechaza extensiones y tipos que no son imagen', () => {
    expect(validarImagen(archivo({ name: 'virus.exe', type: 'application/x-msdownload' }))).toBeTruthy();
    expect(validarImagen(archivo({ name: 'truco.jpg', type: 'application/pdf' }))).toBeTruthy();
  });

  it('el .ico solo vale para el favicon', () => {
    const ico = archivo({ name: 'favicon.ico', type: 'image/x-icon' });
    expect(validarImagen(ico)).toBeTruthy();
    expect(validarImagen(ico, { permitirIco: true })).toBeNull();
    expect(validarImagen(archivo({ name: 'f.ico', type: '' }), { permitirIco: true })).toBeNull();
    expect(validarImagen(archivo({ name: 'f.ico', type: 'image/vnd.microsoft.icon' }), { permitirIco: true })).toBeNull();
    expect(validarImagen(archivo({ name: 'f.ico', type: 'application/pdf' }), { permitirIco: true })).toBeTruthy();
  });

  it('un GIF no se comprime: mas de 1 MB se rechaza', () => {
    expect(validarImagen(archivo({ name: 'a.gif', type: 'image/gif', size: TAMANO_MAX_IMAGEN + 1 }))).toMatch(/1 MB/);
  });

  it('rechaza originales absurdos, con el peso en el mensaje', () => {
    expect(validarImagen(archivo({ size: TAMANO_MAX_ORIGINAL + 1 }))).toMatch(/25 MB/);
  });
});

describe('validarAudio', () => {
  it('acepta un mp3 y sus variantes de tipo', () => {
    expect(validarAudio(archivo({ name: 'tema.mp3', type: 'audio/mpeg' }))).toBeNull();
    expect(validarAudio(archivo({ name: 'tema.m4a', type: 'audio/x-m4a' }))).toBeNull();
    expect(validarAudio(archivo({ name: 'tema.mp3', type: '' }))).toBeNull();
  });
  it('rechaza lo que no es audio, aunque la extension sea valida', () => {
    expect(validarAudio(archivo({ name: 'foto.jpg', type: 'image/jpeg' }))).toBeTruthy();
    expect(validarAudio(archivo({ name: 'truco.mp3', type: 'application/pdf' }))).toBeTruthy();
  });
  it('rechaza lo que pasa el limite, con el peso en el mensaje', () => {
    expect(validarAudio(archivo({ name: 'largo.mp3', type: 'audio/mpeg', size: TAMANO_MAX_AUDIO + 1 }))).toMatch(/máximo es 3 MB/);
  });
  it('el tope de audio del panel es el mismo que el del worker', () => {
    expect(TAMANO_MAX_AUDIO).toBe(3 * 1024 * 1024);
    expect(MAX_AUDIO).toBe(TAMANO_MAX_AUDIO);
  });
});

describe('uploadTenantImage', () => {
  it('comprime y sube al worker de R2 con el token, el tenant y el tipo', async () => {
    const url = await uploadTenantImage(TENANT, archivo(), { prefix: 'producto' });

    expect(mockComprimir).toHaveBeenCalledTimes(1);
    const [destino, opciones] = mockFetch.mock.calls[0];
    const u = new URL(destino);
    expect(`${u.origin}${u.pathname}`).toBe(URL_SUBIDA);
    expect(u.searchParams.get('tenant')).toBe(TENANT);
    expect(u.searchParams.get('tipo')).toBe('producto');
    expect(u.searchParams.get('ext')).toBe('webp');
    expect(opciones.method).toBe('POST');
    expect(opciones.headers.Authorization).toBe('Bearer tok');
    expect(opciones.headers['Content-Type']).toBe('image/webp');
    expect(url).toBe(URL_R2);
  });

  it('sin tenantId falla en vez de subir a cualquier lado', async () => {
    await expect(uploadTenantImage(null, archivo())).rejects.toThrow(/tenantId/);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('no sube si el archivo no pasa la validacion', async () => {
    const r = await uploadTenantImage(TENANT, archivo({ name: 'x.exe', type: 'application/x-msdownload' }));
    expect(r.__error).toBeTruthy();
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('el prefijo se sanea antes de mandarlo', async () => {
    await uploadTenantImage(TENANT, archivo(), { prefix: '../../otro' });
    const tipo = new URL(mockFetch.mock.calls[0][0]).searchParams.get('tipo');
    expect(tipo).toBe('otro');
  });

  it('si despues de comprimir sigue pasando 1 MB, no sube', async () => {
    mockComprimir.mockResolvedValue({ blob: { size: TAMANO_MAX_IMAGEN + 1 }, tipo: 'image/png', ext: 'png' });
    const r = await uploadTenantImage(TENANT, archivo({ name: 'logo.png', type: 'image/png' }));
    expect(r.__error).toMatch(/1 MB/);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('una foto que el navegador no puede leer da un mensaje claro', async () => {
    mockComprimir.mockRejectedValue(new Error('decode'));
    const r = await uploadTenantImage(TENANT, archivo());
    expect(r.__error).toMatch(/No pudimos leer/);
  });

  it('el favicon .ico no se comprime', async () => {
    await uploadTenantImage(TENANT, archivo({ name: 'f.ico', type: 'image/x-icon' }), { prefix: 'favicon' });
    expect(mockComprimir).not.toHaveBeenCalled();
    expect(new URL(mockFetch.mock.calls[0][0]).searchParams.get('ext')).toBe('ico');
  });

  it('sin sesion no intenta subir', async () => {
    mockGetSession.mockResolvedValue({ data: { session: null } });
    const r = await uploadTenantImage(TENANT, archivo());
    expect(r.__error).toMatch(/sesión/);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('los rechazos del worker vuelven en castellano', async () => {
    mockFetch.mockResolvedValueOnce(respuesta(413, { error: 'muy_pesado' }));
    expect((await uploadTenantImage(TENANT, archivo())).__error).toMatch(/1 MB/);
    mockFetch.mockResolvedValueOnce(respuesta(403, { error: 'sin_permiso' }));
    expect((await uploadTenantImage(TENANT, archivo())).__error).toMatch(/no puede subir/);
    mockFetch.mockRejectedValueOnce(new Error('offline'));
    expect((await uploadTenantImage(TENANT, archivo())).__error).toMatch(/Probá de nuevo/);
  });
});

describe('uploadTenantAudio', () => {
  it('sube el audio tal cual, con su tipo', async () => {
    const r = await uploadTenantAudio(TENANT, archivo({ name: 'tema.mp3', type: '', size: 3 * 1024 * 1024 }));
    expect(mockComprimir).not.toHaveBeenCalled();
    const [destino, opciones] = mockFetch.mock.calls[0];
    expect(new URL(destino).searchParams.get('tipo')).toBe('musica');
    expect(opciones.headers['Content-Type']).toBe('audio/mpeg');
    expect(r).toBe(URL_R2);
  });
});
