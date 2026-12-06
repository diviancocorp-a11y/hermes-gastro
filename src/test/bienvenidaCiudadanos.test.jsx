import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import _BienvenidaCiudadanos from '../catalog-pro/plantillas/ciudadanos/BienvenidaCiudadanos';

beforeEach(() => {
  vi.useFakeTimers();
  sessionStorage.clear();
  history.replaceState(null, '', '/');
  window.matchMedia = vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });
const pintar = () => render(<_BienvenidaCiudadanos><a href="#proyectos">Proyectos</a></_BienvenidaCiudadanos>);

describe('bienvenida institucional', () => {
  it('libera contenido a los 3000 ms sin mover el foco y no se repite en la sesión', () => {
    const foco = document.activeElement;
    const { container, unmount } = pintar();
    expect(screen.getByRole('status')).toHaveTextContent('Bienvenidos, ciudadanos del mundo');
    expect(container.firstChild).toHaveAttribute('inert');
    expect(container.querySelectorAll('.cdm-bienvenida__fila')).toHaveLength(7);
    expect(container.querySelector('.cdm-bienvenida__idiomas')).not.toHaveTextContent('ciudadanos del mundo');
    expect(container.querySelector('[lang="ar"]')).toHaveAttribute('dir', 'rtl');
    act(() => vi.advanceTimersByTime(2999));
    expect(screen.getByRole('status')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(container.firstChild).not.toHaveAttribute('inert');
    expect(document.activeElement).toBe(foco);
    unmount(); pintar();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
  it('respeta los enlaces directos', () => {
    const timer = vi.spyOn(window, 'setTimeout');
    history.replaceState(null, '', '/#proyectos'); pintar();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(timer.mock.calls.some((call) => call[1] === 3000)).toBe(false);
  });
  it('omite la apertura con movimiento reducido', () => {
    const timer = vi.spyOn(window, 'setTimeout');
    window.matchMedia = vi.fn(() => ({ matches: true })); pintar();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(timer.mock.calls.some((call) => call[1] === 3000)).toBe(false);
  });
  it('termina aunque el almacenamiento esté bloqueado', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('bloqueado'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('bloqueado'); });
    pintar(); act(() => vi.advanceTimersByTime(3000));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
  it('limpia el temporizador y los listeners al desmontar', () => {
    const timer = vi.spyOn(window, 'setTimeout');
    const clear = vi.spyOn(window, 'clearTimeout');
    const remover = vi.spyOn(window, 'removeEventListener');
    const { unmount } = pintar(); unmount();
    const index = timer.mock.calls.findIndex((call) => call[1] === 3000);
    expect(index).toBeGreaterThanOrEqual(0);
    expect(clear).toHaveBeenCalledWith(timer.mock.results[index].value);
    expect(remover).toHaveBeenCalledWith('hashchange', expect.any(Function));
    expect(window.matchMedia.mock.results.at(-1).value.removeEventListener).toHaveBeenCalledWith('change', expect.any(Function));
  });
});
