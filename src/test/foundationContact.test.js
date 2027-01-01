import { describe, expect, it } from 'vitest';
import { readFoundationContactBody, validateFoundationContact } from '../../platform/functions/submit-foundation-contact/validation.ts';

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
