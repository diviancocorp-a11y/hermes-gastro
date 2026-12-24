import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const { mockComprimir } = vi.hoisted(() => ({ mockComprimir: vi.fn() }));
vi.mock('../lib/supabase', () => ({ supabase: { auth: { getSession: vi.fn(async () => ({ data: { session: { access_token: 'tok' } } })) } } }));
vi.mock('../lib/comprimirImagen', () => ({ comprimirImagen: mockComprimir }));

import { subirComprobantePedido, MAX_PDF } from '../services/comprobantes';

const ORDER = '33333333-3333-3333-3333-333333333333';
let mockFetch;
beforeEach(() => {
  vi.clearAllMocks();
  mockComprimir.mockResolvedValue({ blob: { size: 100 * 1024 }, tipo: 'image/webp', ext: 'webp' });
  mockFetch = vi.fn(async () => ({ ok: true, status: 200 }));
  vi.stubGlobal('fetch', mockFetch);
});
afterEach(() => vi.unstubAllGlobals());

describe('subirComprobantePedido', () => {
  it('comprime la foto y la manda al worker con el pedido, sin token', async () => {
    expect(await subirComprobantePedido(ORDER, { name: 'c.jpg', type: 'image/jpeg', size: 4e6 })).toBe(true);
    const [url, op] = mockFetch.mock.calls[0];
    expect(url).toMatch(/\/comprobante\?order=33333333/);
    expect(op.headers['Content-Type']).toBe('image/webp');
    expect(op.headers.Authorization).toBeUndefined();
  });

  it('un PDF va tal cual, con tope de 2 MB', async () => {
    expect(await subirComprobantePedido(ORDER, { name: 'c.pdf', type: 'application/pdf', size: 1000 })).toBe(true);
    expect(mockComprimir).not.toHaveBeenCalled();
    expect(await subirComprobantePedido(ORDER, { name: 'c.pdf', type: 'application/pdf', size: MAX_PDF + 1 })).toMatch(/2 MB/);
  });

  it('nunca tira: un fallo vuelve como mensaje', async () => {
    mockFetch.mockRejectedValueOnce(new Error('offline'));
    expect(await subirComprobantePedido(ORDER, { name: 'c.jpg', type: 'image/jpeg', size: 1 })).toMatch(/WhatsApp/);
    mockFetch.mockResolvedValueOnce({ ok: false, status: 409 });
    expect(await subirComprobantePedido(ORDER, { name: 'c.jpg', type: 'image/jpeg', size: 1 })).toMatch(/ya tiene/);
  });
});
