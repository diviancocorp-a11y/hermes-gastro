// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import useVozDico from '../components/landing/useVozDico';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });

function montar() {
  vi.useFakeTimers();
  const micros = [];
  class Reconocimiento {
    constructor() { micros.push(this); }
    start() { this.onstart(); }
    abort = vi.fn();
    stop = vi.fn();
  }
  vi.stubGlobal('webkitSpeechRecognition', Reconocimiento);
  const props = { activo: true, hablando: false, ocupado: false, onFrase: vi.fn() };
  const hook = renderHook(useVozDico, { initialProps: props });
  return { ...hook, micros, props };
}

it('espera el clic, envía una frase final y vuelve a escuchar después de Pipo', () => {
  const { result, rerender, micros, props } = montar();
  expect(micros).toHaveLength(0);
  act(() => result.current.iniciar());
  expect(micros[0].lang).toBe('es-VE');
  expect(result.current.estado).toBe('escuchando');
  const resultado = { isFinal: false, 0: { transcript: 'a'.repeat(250) } };
  const dictar = () => micros[0].onresult({ results: [resultado], resultIndex: 0 });
  act(dictar);
  expect(props.onFrase).not.toHaveBeenCalled();
  resultado.isFinal = true;
  act(() => { dictar(); dictar(); });
  expect(props.onFrase.mock.calls).toEqual([['a'.repeat(240)]]);
  rerender({ ...props, ocupado: true });
  expect(micros[0].abort).toHaveBeenCalledTimes(1);
  expect(result.current.estado).toBe('pensando');
  rerender({ ...props, hablando: true });
  act(() => vi.advanceTimersByTime(2000));
  expect(result.current.estado).toBe('hablando');
  expect(micros).toHaveLength(1);
  rerender(props);
  act(() => vi.advanceTimersByTime(300));
  expect(micros).toHaveLength(2);
  expect(result.current.estado).toBe('escuchando');
});

it('interrumpe al silenciar, cerrar o salir de la pestaña y descarta eventos tardíos', () => {
  const { result, rerender, micros, props } = montar();
  act(() => result.current.iniciar());
  const tardio = micros[0].onresult;
  act(() => result.current.alternarMicro());
  expect(result.current.silenciado).toBe(true);
  expect(micros[0].abort).toHaveBeenCalledTimes(1);
  tardio({ results: [{ isFinal: true, 0: { transcript: 'eco' } }] });
  expect(props.onFrase).not.toHaveBeenCalled();
  act(() => result.current.alternarMicro());
  expect(micros).toHaveLength(2);
  rerender({ ...props, activo: false });
  expect(micros[1].abort).toHaveBeenCalled();
  rerender(props);
  expect(micros).toHaveLength(2);
  act(() => result.current.iniciar());
  act(() => result.current.detener());
  expect(micros[2].abort).toHaveBeenCalled();
  expect(result.current.estado).toBe('inactivo');
});

it.each([['not-allowed', 'denegado'], ['network', 'error']])('con %s requiere otro clic', (error, estado) => {
  const { result, micros } = montar();
  act(() => result.current.iniciar());
  act(() => micros[0].onerror({ error }));
  act(() => vi.advanceTimersByTime(30000));
  expect(micros).toHaveLength(1);
  expect(result.current.estado).toBe(estado);
});

it('al desmontar cancela la vuelta del micrófono tras hablar', () => {
  const { result, rerender, unmount, micros, props } = montar();
  act(() => result.current.iniciar());
  rerender({ ...props, hablando: true });
  rerender(props);
  unmount();
  act(() => vi.advanceTimersByTime(400));
  expect(micros).toHaveLength(1);
});
