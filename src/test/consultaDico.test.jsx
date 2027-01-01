// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import ConsultaDico from '../components/landing/ConsultaDico';
import { WHATSAPP_URL } from '../lib/contactoPlataforma';
import { PREGUNTAS_DICO } from '../lib/preguntasPlataforma';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function abrirConsulta() {
  const onClose = vi.fn();
  const onDiagnostico = vi.fn();
  render(<ConsultaDico onClose={onClose} onDiagnostico={onDiagnostico} />);
  return { dialogo: within(screen.getByRole('dialog', { name: 'Preguntale a Dico' })), onClose, onDiagnostico };
}

function preguntar(dialogo, texto) {
  fireEvent.change(dialogo.getByRole('textbox', { name: 'Tu pregunta' }), { target: { value: texto } });
  fireEvent.click(dialogo.getByRole('button', { name: 'Enviar pregunta' }));
}

it('contesta las preguntas sugeridas con respuestas publicadas', () => {
  const { dialogo } = abrirConsulta();
  const sugerida = PREGUNTAS_DICO.find(({ id }) => id === 'precio');
  fireEvent.click(dialogo.getByRole('button', { name: sugerida.pregunta }));
  expect(dialogo.getByText(sugerida.respuesta)).toBeVisible();
});

it('ofrece las respuestas publicadas ante un error de conexión', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
  const { dialogo } = abrirConsulta();
  preguntar(dialogo, '¿Hay modo offline?');
  expect(dialogo.getByText('¿Hay modo offline?')).toBeVisible();
  expect(await dialogo.findByText(/La IA no está disponible/)).toBeVisible();
  expect(dialogo.getByText(PREGUNTAS_DICO.find(({ id }) => id === 'internet').respuesta)).toBeVisible();
});

it('deriva a WhatsApp si hay límite de consultas y no hay respuesta local', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 429 }));
  const { dialogo } = abrirConsulta();
  preguntar(dialogo, 'astronomía satélites');
  expect(dialogo.getByText('astronomía satélites')).toBeVisible();
  expect(await dialogo.findByRole('link', { name: /Hablar por WhatsApp/ })).toHaveAttribute('href', WHATSAPP_URL);
  PREGUNTAS_DICO.forEach(({ respuesta }) => {
    expect(dialogo.queryByText(respuesta)).toBeNull();
  });
});

it('conserva el contexto de la sugerencia y las repreguntas sin enviar la sesión del visitante', async () => {
  const api = vi.fn().mockResolvedValueOnce({ ok: true, json: async () => ({ respuesta: 'El precio es por local.' }) })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ respuesta: 'Magnus permite varias sucursales.' }) });
  vi.stubGlobal('fetch', api);
  const { dialogo } = abrirConsulta();
  const precio = PREGUNTAS_DICO.find(p => p.id === 'precio');
  fireEvent.click(dialogo.getByRole('button', { name: precio.pregunta }));
  expect(api).not.toHaveBeenCalled();
  preguntar(dialogo, '¿Ese precio es por local?');
  expect(dialogo.getByRole('status')).toBeVisible();
  expect(await dialogo.findByText('El precio es por local.')).toBeVisible();
  preguntar(dialogo, '¿Y con tres?');
  expect(await dialogo.findByText('Magnus permite varias sucursales.')).toBeVisible();
  const [url, opciones] = api.mock.calls[1];
  expect(url).toMatch(/\/functions\/v1\/consulta-dico$/);
  expect(opciones.credentials).toBe('omit');
  expect(opciones.headers).toEqual({ 'Content-Type': 'application/json' });
  expect(JSON.parse(opciones.body).mensajes).toEqual([
    { role: 'user', content: precio.pregunta },
    { role: 'assistant', content: precio.respuesta },
    { role: 'user', content: '¿Ese precio es por local?' },
    { role: 'assistant', content: 'El precio es por local.' },
    { role: 'user', content: '¿Y con tres?' },
  ]);
});

it('cancela la consulta al desmontar la tarjeta', () => {
  const api = vi.fn().mockImplementation((_url, { signal }) => new Promise((_, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason));
  }));
  vi.stubGlobal('fetch', api);
  const { dialogo } = abrirConsulta();
  preguntar(dialogo, '¿Qué plan me conviene?');
  cleanup();
  expect(api.mock.calls[0][1].signal.aborted).toBe(true);
});

it('delega el diagnóstico al flujo de la portada', () => {
  const { dialogo, onDiagnostico } = abrirConsulta();
  fireEvent.click(dialogo.getByRole('button', { name: '¿Cómo empiezo?' }));
  fireEvent.click(dialogo.getByRole('button', { name: 'Empezar mi diagnóstico' }));
  expect(onDiagnostico).toHaveBeenCalledTimes(1);
});

it('permite cerrar la consulta con Escape desde el campo de preguntas', () => {
  const { dialogo, onClose } = abrirConsulta();
  fireEvent.keyDown(dialogo.getByRole('textbox', { name: 'Tu pregunta' }), { key: 'Escape' });
  expect(onClose).toHaveBeenCalledTimes(1);
});
