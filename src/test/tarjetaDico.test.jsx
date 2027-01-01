// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import GuiaScroll from '../components/landing/GuiaScroll';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  llamada.estado = 'inactivo';
});

const abrir = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Consulta a Dico' }));
  return within(screen.getByRole('dialog'));
};

const llamada = { estado: 'inactivo', iniciar: vi.fn(), detener: vi.fn(), alternarMicro: vi.fn(), disponible: true };
vi.mock('../components/landing/useVozDico', () => ({
  default: opciones => {
    llamada.opciones = opciones;
    return llamada;
  },
}));

it('conserva saludo y turnos de ElevenLabs en Chat sin enviar dos veces el dictado', async () => {
  const api = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ respuesta: 'Sí.' }) });
  vi.stubGlobal('fetch', api);
  render(<GuiaScroll cuadro={null} />);
  const panel = abrir();
  fireEvent.click(panel.getByRole('button', { name: 'Hablar con Dico' }));
  expect(llamada.iniciar).toHaveBeenCalledTimes(1);
  act(() => {
    llamada.opciones.onRespuesta('¡Hola!');
    llamada.opciones.onFrase('Tengo una tienda');
    llamada.opciones.onRespuesta('Cuéntame.');
  });
  fireEvent.click(panel.getByRole('tab', { name: 'Chat' }));
  expect(llamada.detener).toHaveBeenCalled();
  expect(llamada.opciones.activo).toBe(false);
  expect(panel.getByText('¡Hola!')).toBeVisible();
  expect(panel.getAllByText('Tú')).toHaveLength(1);
  expect(panel.getByText('Tengo una tienda')).toBeVisible();
  expect(panel.getByText('Cuéntame.')).toBeVisible();
  expect(api).not.toHaveBeenCalled();
  fireEvent.change(panel.getByRole('textbox'), { target: { value: '¿Me sirve?' } });
  fireEvent.click(panel.getByRole('button', { name: 'Enviar pregunta' }));
  await waitFor(() => expect(panel.getByText('Sí.')).toBeVisible());
  expect(JSON.parse(api.mock.calls[0][1].body)).toEqual({ mensajes: [
    { role: 'user', content: 'Tengo una tienda' },
    { role: 'assistant', content: 'Cuéntame.' },
    { role: 'user', content: '¿Me sirve?' },
  ] });
});

it('detiene la lectura del chat antes de iniciar una llamada', () => {
  const audio = { pause: vi.fn(), play: vi.fn().mockResolvedValue() };
  vi.stubGlobal('Audio', class { constructor() { return audio; } });
  render(<GuiaScroll cuadro={null} />);
  const panel = abrir();
  fireEvent.click(panel.getByRole('tab', { name: 'Chat' }));
  fireEvent.click(panel.getByRole('button', { name: 'Voz de Dico' }));
  expect(audio.play).toHaveBeenCalledTimes(1);
  fireEvent.click(panel.getByRole('tab', { name: 'Audio' }));
  expect(audio.pause).toHaveBeenCalled();
  fireEvent.click(panel.getByRole('button', { name: 'Hablar con Dico' }));
  expect(llamada.iniciar).toHaveBeenCalledTimes(1);
});

it.each(['Colgar', 'Minimizar conversación', 'Cerrar consulta', 'Escape'])('detiene el audio al usar %s', salida => {
  llamada.estado = 'escuchando';
  render(<GuiaScroll cuadro={null} />);
  const panel = abrir();
  if (salida === 'Escape') fireEvent.keyDown(document, { key: salida });
  else fireEvent.click(panel.getByRole('button', { name: salida }));
  expect(llamada.detener).toHaveBeenCalled();
});

it('ofrece el chat cuando falta el micrófono', () => {
  llamada.estado = 'sindispositivo';
  render(<GuiaScroll cuadro={null} />);
  const panel = abrir();
  expect(panel.getByText(/No encuentro un micrófono/)).toBeVisible();
  fireEvent.click(panel.getByRole('button', { name: 'Abrir chat' }));
  expect(panel.getByRole('textbox')).toBeVisible();
});

it('abre en Audio sin activar el micrófono, minimiza conservando la charla y la olvida al cerrar', () => {
  render(<GuiaScroll cuadro={null} />);
  let panel = abrir();
  expect(panel.getByRole('tab', { name: 'Audio' })).toHaveAttribute('aria-selected', 'true');
  expect(screen.getByRole('dialog').querySelector('.consulta-personaje .pl-guia-quieto')).toBeVisible();
  expect(llamada.iniciar).not.toHaveBeenCalled();
  fireEvent.click(panel.getByRole('tab', { name: 'Chat' }));
  fireEvent.click(panel.getByRole('button', { name: '¿Cuánto cuesta Dico?' }));
  fireEvent.click(panel.getByRole('button', { name: /Minimizar/ }));
  expect(screen.queryByRole('dialog')).toBeNull();
  panel = abrir();
  expect(panel.getByText(/El plan Paris cuesta/)).toBeVisible();
  fireEvent.click(panel.getByRole('button', { name: /Cerrar/ }));
  panel = abrir();
  fireEvent.click(panel.getByRole('tab', { name: 'Chat' }));
  expect(panel.queryByText(/El plan Paris cuesta/)).toBeNull();
});
