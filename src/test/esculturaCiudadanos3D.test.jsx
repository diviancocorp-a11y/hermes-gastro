import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import _Escultura3D from '../catalog-pro/plantillas/ciudadanos/escultura3d/Escultura3D';
import { montarEscena } from '../catalog-pro/plantillas/ciudadanos/escultura3d/escena';

vi.mock('../catalog-pro/plantillas/ciudadanos/escultura3d/escena', () => ({ montarEscena: vi.fn() }));

let entrar;
beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback) { entrar = () => callback([{ isIntersecting: true }]); }
    observe() {}
    disconnect() {}
  });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.resetAllMocks(); });

describe('escultura en la página de la fundación', () => {
  it('reserva el modelo para cuando es visible y conserva el foco de lectura', async () => {
    const liberar = vi.fn();
    montarEscena.mockImplementation((_canvas, alMostrar) => { alMostrar(); return { liberar }; });
    const vista = render(<><a href="#foto">La obra</a><_Escultura3D /></>);
    const enlace = screen.getByRole('link'); enlace.focus();
    expect(montarEscena).not.toHaveBeenCalled();
    act(entrar);
    await waitFor(() => expect(vista.container.querySelector('canvas')).toHaveAttribute('tabindex', '0'));
    expect(document.activeElement).toBe(enlace);
    expect(screen.queryByRole('button')).toBeNull();
    vista.unmount();
    expect(liberar).toHaveBeenCalledOnce();
  });

  it('sigue mostrando un render al perder WebGL y libera la sesión', async () => {
    const liberar = vi.fn();
    montarEscena.mockImplementation((_canvas, alMostrar) => { alMostrar(); return { liberar }; });
    const vista = render(<_Escultura3D />);
    act(entrar);
    await waitFor(() => expect(vista.container.firstChild).toHaveAttribute('data-estado','listo'));
    act(() => montarEscena.mock.calls[0][2]());
    expect(screen.getByRole('img', { name: /vista frontal/i })).toBeInTheDocument();
    expect(vista.container.querySelector('canvas')).toHaveAttribute('aria-hidden','true');
    expect(liberar).toHaveBeenCalledOnce();
  });
});
