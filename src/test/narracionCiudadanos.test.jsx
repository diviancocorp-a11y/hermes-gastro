import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import _NarracionCiudadanos from '../catalog-pro/plantillas/ciudadanos/NarracionCiudadanos';

const narracion = { id: 'a', titulo: 'Una conversación', src: '/narracion-a.mp3', transcripcion: 'Texto íntegro de la narración autorizada.', duracion: 31.44 };
beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function () {
    Object.defineProperty(this, 'paused', { configurable: true, value: false });
    fireEvent.play(this); return Promise.resolve();
  });
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function () {
    Object.defineProperty(this, 'paused', { configurable: true, value: true });
    fireEvent.pause(this);
  });
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('narraciones autorizadas de Ciudadanos del Mundo', () => {
  it('no carga ni reproduce automáticamente y permite buscar y leer la transcripción', async () => {
    const { container } = render(<_NarracionCiudadanos narracion={narracion} />);
    const audio = container.querySelector('audio');
    expect(audio).toHaveAttribute('preload', 'none'); expect(audio).not.toHaveAttribute('autoplay');
    expect(audio.play).not.toHaveBeenCalled();
    expect(screen.getByText('Narración recreada con voz autorizada de Milagro.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir Una conversación' }));
    expect(await screen.findByRole('button', { name: 'Pausar Una conversación' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.change(screen.getByRole('slider', { name: 'Posición de Una conversación' }), { target: { value: '10.2' } });
    expect(audio.currentTime).toBe(10.2); expect(screen.getByText('0:10 / 0:31')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Leer transcripción'));
    expect(container.querySelector('details')).toHaveAttribute('open');
    expect(screen.getByText(narracion.transcripcion)).toBeVisible();
    expect(screen.getByText(/no es una grabación histórica/)).toBeVisible();
  });
  it('pausa la anterior al iniciar otra y pausa al desmontar', async () => {
    const { container, unmount } = render(<><_NarracionCiudadanos narracion={narracion} /><_NarracionCiudadanos narracion={{ ...narracion, id: 'b', titulo: 'Otra conversación', src: '/narracion-b.mp3' }} /></>);
    const [primera, segunda] = container.querySelectorAll('audio');
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir Una conversación' }));
    await screen.findByRole('button', { name: 'Pausar Una conversación' });
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir Otra conversación' }));
    await screen.findByRole('button', { name: 'Pausar Otra conversación' });
    expect(primera.paused).toBe(true); expect(segunda.paused).toBe(false);
    expect(within(screen.getByRole('group', { name: 'Una conversación' })).getByRole('button')).toHaveAccessibleName('Reproducir Una conversación');
    unmount(); expect(segunda.paused).toBe(true);
  });
  it('ofrece un error recuperable y conserva la transcripción si falla el audio', async () => {
    HTMLMediaElement.prototype.play.mockRejectedValueOnce(new Error('sin conexión'));
    render(<_NarracionCiudadanos narracion={narracion} />);
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir Una conversación' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('intentarlo de nuevo o leer la transcripción');
    expect(screen.getByRole('button', { name: 'Reproducir Una conversación' })).toBeInTheDocument();
    expect(screen.getByText(narracion.transcripcion)).toBeInTheDocument();
  });
});
