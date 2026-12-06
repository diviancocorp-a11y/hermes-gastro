import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import _Escultura3D from '../catalog-pro/plantillas/ciudadanos/escultura3d/Escultura3D';
import { montarEscena } from '../catalog-pro/plantillas/ciudadanos/escultura3d/escena';

vi.mock('../catalog-pro/plantillas/ciudadanos/escultura3d/escena', () => ({ montarEscena: vi.fn() }));
afterEach(() => { cleanup(); vi.resetAllMocks(); });

describe('estudio tridimensional de Libertad y Paz', () => {
  it('reserva WebGL al abrir el estudio y libera la sesión al salir de la página', async () => {
    const liberar = vi.fn();
    montarEscena.mockReturnValue({ liberar, mover: vi.fn() });
    const vista = render(<_Escultura3D />);
    expect(montarEscena).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Explorar en 3D' }));
    await screen.findByRole('button', { name: 'Cerrar 3D' });
    expect(montarEscena).toHaveBeenCalledTimes(1);
    vista.unmount();
    expect(liberar).toHaveBeenCalledTimes(1);
  });

  it('recupera la vista frontal al perder el contexto y permite volver a abrir y cerrar el modelo', async () => {
    const liberarPrimera = vi.fn(), liberarSegunda = vi.fn();
    montarEscena.mockReturnValueOnce({ liberar: liberarPrimera, mover: vi.fn() })
      .mockReturnValueOnce({ liberar: liberarSegunda, mover: vi.fn() });
    render(<_Escultura3D />);
    fireEvent.click(screen.getByRole('button', { name: 'Explorar en 3D' }));
    await screen.findByRole('button', { name: 'Cerrar 3D' });
    act(() => montarEscena.mock.calls[0][1]());
    expect(screen.getByRole('img', { name: /vista frontal de la propuesta/i })).toBeInTheDocument();
    expect(liberarPrimera).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: /reintentar/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'Cerrar 3D' }));
    expect(liberarSegunda).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Explorar en 3D' })).toBeInTheDocument();
  });
});
