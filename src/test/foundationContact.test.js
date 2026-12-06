import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFoundationContactBody, validateFoundationContact } from '../../platform/functions/submit-foundation-contact/validation.ts';
import { submitFoundationContact } from '../services/foundationContact';

const { invoke, esVistaPrevia } = vi.hoisted(() => ({ invoke: vi.fn(), esVistaPrevia: vi.fn() }));
vi.mock('../lib/supabase', () => ({ supabase: { functions: { invoke } } }));
vi.mock('../lib/vistaPrevia', () => ({ esVistaPrevia }));

const payload = {
  request_id: '6d2d0af2-8461-4fac-bab4-b65ecb13c626',
  category: 'aporte',
  name: ' Persona de prueba ',
  email: 'ejemplo@example.test',
  phone: '+58 (212) 555-0100',
  message: 'Texto sintético',
  project: 'libertad-y-paz',
  consent: true,
  website: '',
};

describe('validación de contacto de la fundación', () => {
  it('normaliza datos de contacto y separa campos de persistencia de los de control', () => {
    const contact = validateFoundationContact({ ...payload, portfolio: 'https://example.test/galeria' });
    expect(contact).toEqual({
      id: payload.request_id, category: 'aporte', name: 'Persona de prueba',
      email: payload.email, phone: '+582125550100', message: payload.message,
      project: 'libertad-y-paz', portfolio: 'https://example.test/galeria',
    });
  });

  it.each([
    { category: 'venta' }, { tenant_id: 'otro' }, { consent: false }, { website: 'spam' },
    { request_id: 'no-es-uuid' }, { email: 'email sin dominio' }, { phone: '+1 ()-' },
    { name: { text: 'Persona' } }, { message: 'a'.repeat(3001) },
    { portfolio: 'javascript:alert(1)' }, { project: 'otro-proyecto' },
    { project: undefined }, { category: 'embajada' },
  ])('rechaza datos fuera del contrato %j', (cambio) => {
    expect(validateFoundationContact({ ...payload, ...cambio })).toBeNull();
  });

  it('puede guardar una consulta sin proyecto cuando no es un aporte', () => {
    expect(validateFoundationContact({
      ...payload, category: 'embajada', project: undefined, organization: 'Delegación de prueba',
    })).toMatchObject({ category: 'embajada', project: null, organization: 'Delegación de prueba' });
  });

  it('limita el flujo de bytes aunque no haya Content-Length', async () => {
    const req = new Request('https://example.test', { method: 'POST', body: 'a'.repeat(16385) });
    expect(req.headers.get('Content-Length')).toBeNull();
    expect(await readFoundationContactBody(req)).toEqual({ tooLarge: true });
  });

  it('distingue JSON válido de un cuerpo roto', async () => {
    const req = (body) => new Request('https://example.test', { method: 'POST', body });
    expect(await readFoundationContactBody(req(JSON.stringify(payload)))).toEqual({ value: payload });
    expect(await readFoundationContactBody(req('{'))).toEqual({ value: null });
  });
});

describe('envío de contacto de la fundación', () => {
  beforeEach(() => {
    invoke.mockReset();
    esVistaPrevia.mockReset().mockReturnValue(false);
  });

  it('puede reintentar sin cambiar la clave y exige confirmación del id correcto', async () => {
    const id = payload.request_id;
    invoke.mockRejectedValueOnce(new Error('perdió conexión'))
      .mockResolvedValueOnce({ data: { id, received: true }, error: null });
    await expect(submitFoundationContact(payload)).rejects.toMatchObject({ code: 'unavailable' });
    await expect(submitFoundationContact(payload)).resolves.toEqual({ id });
    expect(invoke.mock.calls).toEqual([
      ['submit-foundation-contact', { body: payload }],
      ['submit-foundation-contact', { body: payload }],
    ]);
    invoke.mockResolvedValueOnce({ data: { id: 'id distinto', received: true }, error: null });
    await expect(submitFoundationContact(payload)).rejects.toMatchObject({ code: 'unavailable' });
  });

  it('traduce el límite sin exponer el mensaje devuelto por el servidor', async () => {
    invoke.mockResolvedValue({
      data: null,
      error: { context: new Response(JSON.stringify({ code: 'rate_limited', error: 'detalle interno' })) },
    });
    await expect(submitFoundationContact(payload)).rejects.toMatchObject({
      code: 'rate_limited', message: 'Se enviaron varias solicitudes seguidas. Inténtalo más tarde.',
    });
  });

  it('no escribe ni simula recepción en una vista previa', async () => {
    esVistaPrevia.mockReturnValue(true);
    await expect(submitFoundationContact(payload)).rejects.toMatchObject({ code: 'vista_previa' });
    expect(invoke).not.toHaveBeenCalled();
  });
});
