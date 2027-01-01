// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import useVozDico from '../components/landing/useVozDico';

function entorno() {
  const pistas = Object.assign(new EventTarget(), { stop: vi.fn(), readyState: 'live', enabled: true });
  const flujo = { getTracks: () => [pistas], getAudioTracks: () => [pistas] };
  const obtenerMicro = vi.fn().mockResolvedValue(flujo);
  vi.stubGlobal('navigator', Object.assign(Object.create(navigator), { mediaDevices: { getUserMedia: obtenerMicro } }));
  const sockets = [], fuentes = [];
  const nodo = () => ({ connect: vi.fn(), disconnect: vi.fn() });
  const procesador = nodo();
  const contexto = {
    resume: vi.fn().mockResolvedValue(), close: vi.fn().mockResolvedValue(), state: 'running',
    currentTime: 1, sampleRate: 48000, destination: {},
    createScriptProcessor: () => procesador, createMediaStreamSource: nodo,
    createBuffer: (_, n, hz) => ({ duration: n / hz, getChannelData: () => new Float32Array(n) }),
    createBufferSource: () => {
      const fuente = { ...nodo(), start: vi.fn(), stop: vi.fn() };
      fuentes.push(fuente);
      return fuente;
    },
  };
  vi.stubGlobal('AudioContext', class { constructor() { return contexto; } });
  vi.stubGlobal('WebSocket', class {
    constructor(url) { this.url = url; sockets.push(this); }
    readyState = 1;
    bufferedAmount = 0;
    send = vi.fn();
    close = vi.fn();
    recibir(type, payload = {}) { this.onmessage({ data: JSON.stringify({ type, ...payload }) }); }
  });
  return { sockets, fuentes, procesador, contexto, pistas, obtenerMicro, flujo };
}
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('transmite voz al agente, reproduce Pipo una sola vez y deja de enviar voz mientras habla o está silenciado', async () => {
  const { sockets, fuentes, procesador, contexto, pistas } = entorno();
  const onFrase = vi.fn(), onRespuesta = vi.fn();
  const { result, rerender } = renderHook(({ activo }) => useVozDico({ activo, onFrase, onRespuesta }),
    { initialProps: { activo: true } });
  act(() => { result.current.iniciar(); result.current.iniciar(); });
  await waitFor(() => expect(sockets).toHaveLength(1));
  const [ws] = sockets;
  expect(ws.url).toMatch(/^wss:\/\/api\.elevenlabs\.io\/v1\/convai\/conversation\?agent_id=agent_/);
  act(() => {
    ws.onopen();
    ws.recibir('conversation_initiation_metadata', { conversation_initiation_metadata_event: {
      agent_output_audio_format: 'pcm_16000', user_input_audio_format: 'pcm_16000',
    } });
    ws.recibir('ping', { ping_event: { event_id: 12 } });
  });
  expect(ws.send.mock.calls.map(([msg]) => JSON.parse(msg))).toEqual([
    { type: 'conversation_initiation_client_data' }, { type: 'pong', event_id: 12 },
  ]);
  const bloque = { getChannelData: () => new Float32Array(6).fill(0.5) };
  const enviar = () => {
    procesador.onaudioprocess({ inputBuffer: bloque, outputBuffer: bloque });
    return atob(JSON.parse(ws.send.mock.lastCall[0]).user_audio_chunk);
  };
  expect([...enviar()].map(char => char.charCodeAt(0))).toEqual([0,64,0,64]);
  act(() => {
    ws.recibir('user_transcript', { user_transcription_event: { user_transcript: 'Hola' } });
    ws.recibir('agent_response', { agent_response_event: { agent_response: 'Cuéntame.' } });
    ws.recibir('audio', { audio_event: { audio_base_64: 'AAAAAA==' } });
  });
  expect(onFrase).toHaveBeenCalledWith('Hola');
  expect(onRespuesta).toHaveBeenCalledWith('Cuéntame.');
  expect(fuentes[0].start).toHaveBeenCalledOnce();
  expect(result.current.estado).toBe('hablando');
  expect(enviar()).toBe('\0\0\0\0');
  act(() => fuentes[0].onended());
  contexto.currentTime = 2;
  act(() => result.current.alternarMicro());
  expect(pistas.enabled).toBe(false);
  expect(enviar()).toBe('\0\0\0\0');
  act(() => result.current.alternarMicro());
  expect(enviar()).not.toBe('\0\0\0\0');
  rerender({ activo: false });
  expect(pistas.stop).toHaveBeenCalledOnce();
  expect(ws.close).toHaveBeenCalledOnce();
  expect(contexto.close).toHaveBeenCalledOnce();
  expect(result.current.estado).toBe('inactivo');
});

it('deja reintentar tras denegar el permiso y cierra el micrófono si falla la red', async () => {
  const { obtenerMicro, sockets, pistas } = entorno();
  obtenerMicro.mockRejectedValueOnce(new DOMException('denied', 'NotAllowedError'));
  const { result } = renderHook(() => useVozDico({ activo: true }));
  act(() => result.current.iniciar());
  await waitFor(() => expect(result.current.estado).toBe('denegado'));
  expect(sockets).toHaveLength(0);
  act(() => result.current.iniciar());
  await waitFor(() => expect(sockets).toHaveLength(1));
  act(() => sockets[0].onerror());
  expect(result.current.estado).toBe('error');
  expect(pistas.stop).toHaveBeenCalledOnce();
});

it('descarta un permiso que llega después de colgar', async () => {
  const { obtenerMicro, sockets, flujo, pistas } = entorno();
  let resolver;
  obtenerMicro.mockReturnValueOnce(new Promise(resolve => { resolver = resolve; }));
  const { result } = renderHook(() => useVozDico({ activo: true }));
  act(() => result.current.iniciar());
  await waitFor(() => expect(obtenerMicro).toHaveBeenCalled());
  act(() => result.current.detener());
  await act(async () => resolver(flujo));
  expect(pistas.stop).toHaveBeenCalledOnce();
  expect(sockets).toHaveLength(0);
});
