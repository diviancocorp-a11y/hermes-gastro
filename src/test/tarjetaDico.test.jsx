// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import GuiaScroll from '../components/landing/GuiaScroll';

vi.mock('../components/dico/DicoPhysical', () => ({ default: () => <span data-testid="personaje" /> }));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const abrir = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Consulta a Dico' }));
  return within(screen.getByRole('dialog'));
};

it('envía el dictado a Pipo una vez y no escucha su propia respuesta', async () => {
  const micros = [];
  vi.stubGlobal('SpeechRecognition', class {
    constructor() { micros.push(this); }
    start() { this.onstart(); }
    stop() {}
    abort = vi.fn();
  });
  const audio = { play: vi.fn().mockResolvedValue(), pause: vi.fn() };
  vi.stubGlobal('Audio', class { constructor() { return audio; } });
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL() { return 'blob:pipo'; }
    static revokeObjectURL() {}
  });
  const api = vi.fn().mockResolvedValue({
    ok: true, json: async () => ({ respuesta: 'Cuéntame.', audioBase64: 'YWJj' }),
  });
  vi.stubGlobal('fetch', api);
  render(<GuiaScroll cuadro={null} />);
  const panel = abrir();
  fireEvent.click(panel.getByRole('button', { name: 'Hablar con Dico' }));
  expect(micros[0].lang).toBe('es-VE');
  act(() => micros[0].onresult({ results: [{ isFinal: true, 0: { transcript: 'Tengo una tienda' } }] }));
  await waitFor(() => expect(audio.play).toHaveBeenCalledTimes(1));
  expect(api).toHaveBeenCalledTimes(1);
  expect(JSON.parse(api.mock.calls[0][1].body)).toEqual({
    voz: true, mensajes: [{ role: 'user', content: 'Tengo una tienda' }],
  });
  expect(micros[0].abort).toHaveBeenCalled();
  expect(micros).toHaveLength(1);
  act(() => audio.onended());
  await waitFor(() => expect(micros).toHaveLength(2));
  api.mockImplementationOnce((_url, { signal }) => new Promise((_, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason));
  }));
  act(() => micros[1].onresult({ results: [{ isFinal: true, 0: { transcript: '¿Qué recomiendas?' } }] }));
  fireEvent.click(panel.getByRole('button', { name: 'Colgar' }));
  expect(micros[1].abort).toHaveBeenCalled();
  expect(api.mock.calls[1][1].signal.aborted).toBe(true);
  await waitFor(() => expect(panel.getByRole('button', { name: 'Hablar con Dico' })).toHaveFocus());
});

it('abre en Audio sin activar el micrófono, minimiza conservando la charla y la olvida al cerrar', () => {
  const reconocimiento = vi.fn();
  vi.stubGlobal('SpeechRecognition', reconocimiento);
  render(<GuiaScroll cuadro={null} />);
  let panel = abrir();
  expect(panel.getByRole('tab', { name: 'Audio' })).toHaveAttribute('aria-selected', 'true');
  expect(panel.getByTestId('personaje')).toBeVisible();
  expect(reconocimiento).not.toHaveBeenCalled();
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
