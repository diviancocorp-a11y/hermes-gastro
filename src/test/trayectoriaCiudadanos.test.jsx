import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import _TrayectoriaCiudadanos from '../catalog-pro/plantillas/ciudadanos/TrayectoriaCiudadanos';

vi.mock('../catalog-pro/plantillas/ciudadanos/narracionesViajesCiudadanos', () => ({
  NARRACIONES_VIAJES: Object.fromEntries(['china', 'tailandia', 'singapur', 'indonesia', 'malasia', 'paris', 'estambul', 'egipto', 'israel'].map((id) => [id, { id: `viaje-${id}`, titulo: 'Escuchar este viaje', src: `/viaje-${id}.mp3`, transcripcion: `Relato autorizado de ${id}`, duracion: 35 }])),
}));

beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function () {
    Object.defineProperty(this, 'paused', { configurable: true, value: false });
    fireEvent.play(this); return Promise.resolve();
  });
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function () {
    Object.defineProperty(this, 'paused', { configurable: true, value: true }); fireEvent.pause(this);
  });
});

const FUENTE_CHINA = 'https://www.facebook.com/permalink.php?story_fbid=pfbid0YagW8sizseAAmw1Gq9L5LedxxtjNUy917HnHGQ5KtetTpcrJqyrYSwPjZYdpvyQAl&id=100063579787226';

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

function abrirHistoria(lugar) {
  const { container } = render(<_TrayectoriaCiudadanos />);
  const dialogo = container.querySelector('dialog');
  // jsdom no implementa los métodos del diálogo nativo.
  dialogo.showModal = () => dialogo.setAttribute('open', '');
  dialogo.close = () => {
    dialogo.removeAttribute('open');
    fireEvent(dialogo, new Event('close'));
  };
  const abrir = screen.getByRole('button', { name: `Leer la historia de ${lugar}` });
  fireEvent.click(abrir);
  const historia = screen.getByRole('dialog', { name: lugar });
  return { abrir, historia };
}

describe('cartas de trayectoria de Ciudadanos del Mundo', () => {
  it('identifica la adaptación del relato de Rosa, enlaza el original y devuelve el foco al cerrar', () => {
    const lugar = 'China, un viaje compartido';
    const { abrir, historia } = abrirHistoria(lugar);
    const carta = within(historia);
    expect(carta.getByRole('heading', { name: lugar })).toBeVisible();
    expect(carta.getByText('Adaptación editorial del relato de Rosa')).toBeVisible();
    expect(historia).toHaveTextContent('Fecha del viaje: 2007 · Fotografía publicada el 28 de mayo de 2011');
    expect(historia).toHaveTextContent('Fecha del relato: 17 de mayo de 2008 · Publicado el 21 de octubre de 2019');
    expect(carta.getByRole('heading', { name: 'Otro relato de China: Rosa, 2008' })).toBeVisible();
    expect(historia).toHaveTextContent('El álbum de 2007 y el relato de Rosa fechado en 2008 son registros distintos.');
    expect(carta.getByRole('link', { name: 'Consultar el relato de Rosa en Facebook' })).toHaveAttribute('href', FUENTE_CHINA);

    const cerrar = carta.getByRole('button', { name: 'Cerrar historia' });
    cerrar.focus();
    fireEvent.click(cerrar);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(abrir).toHaveFocus();
  });

  it.each([
    ['Tailandia', 'Fecha del viaje: Agosto de 2009 · Fotografía publicada el 16 de junio de 2011'],
    ['Estambul', 'Fecha del viaje: Septiembre de 2010 · Fotografía publicada el 29 de mayo de 2011'],
    ['Egipto', 'Fecha del viaje: Septiembre de 2010 · Fotografía publicada el 29 de mayo de 2011'],
  ])('identifica la carta de %s como borrador editorial y distingue la fecha disponible', (lugar, fecha) => {
    const { historia } = abrirHistoria(lugar);
    const carta = within(historia);
    expect(carta.getByText('Borrador editorial · pendiente de revisión')).toBeVisible();
    expect(carta.queryByText(/Rosa|testimonio firmado/i)).not.toBeInTheDocument();
    expect(historia).toHaveTextContent(fecha);
    expect(carta.getByRole('link', { name: 'Consultar la fuente en Facebook' })).toHaveAttribute('href', expect.stringContaining('facebook.com/media/set/'));
  });

  it.each([
    ['Singapur', 'Septiembre de 2009', '17 de junio de 2011', '112617685495686', 'Descripción editorial del archivo fotográfico'],
    ['Indonesia', 'Septiembre de 2009', '17 de junio de 2011', '112539318836856', 'Adaptación editorial de la leyenda del archivo'],
    ['Malasia', 'Septiembre de 2009', '17 de junio de 2011', '112525858838202', 'Descripción editorial del archivo fotográfico'],
    ['París', 'Primavera de 2010', '29 de mayo de 2011', '107002126057242', 'Descripción editorial del archivo fotográfico'],
    ['Israel · Tierra Santa', 'Septiembre de 2010', '30 de junio de 2011', '116258138464974', 'Adaptación editorial de la leyenda del archivo'],
  ])('abre el archivo de %s con fechas y procedencia independientes', (lugar, viaje, publicacion, album, nota) => {
    const { abrir, historia } = abrirHistoria(lugar);
    expect(historia).toHaveTextContent(`Fecha del viaje: ${viaje} · Fotografía publicada el ${publicacion}`);
    expect(within(historia).getByText(nota)).toBeVisible();
    expect(historia.querySelectorAll('.cdm-trayectoria__texto-carta > p')).toHaveLength(2);
    expect(within(historia).getByRole('link', { name: 'Consultar la fuente en Facebook' })).toHaveAttribute('href', `https://www.facebook.com/media/set/?set=a.${album}&type=3`);
    fireEvent(historia, new Event('cancel', { cancelable: true }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(abrir).toHaveFocus();
  });

  it('agrupa nueve viajes sin inventar el orden entre viajes del mismo mes', () => {
    const { container } = render(<_TrayectoriaCiudadanos />);
    expect([...container.querySelectorAll('ol [data-cdm-evento]')].map((evento) => evento.dataset.cdmEvento)).toEqual(['china', 'tailandia', 'singapur', 'indonesia', 'malasia', 'paris', 'estambul', 'egipto', 'israel']);
    expect(screen.getByText(/Los viajes que comparten mes se agrupan sin afirmar cuál ocurrió primero/)).toBeInTheDocument();
    expect(container.querySelector('[data-cdm-evento="paris"] time')).toHaveAttribute('datetime', '2010');
    expect(container.querySelector('[data-cdm-evento="israel"] img')).toHaveAttribute('alt', 'Una viajera en una parada del itinerario del álbum de Tierra Santa.');
  });

  it.each(['Cerrar historia', 'Escape'])('detiene la narración al cerrar con %s y la reinicia al volver', async (modo) => {
    const { abrir, historia } = abrirHistoria('China, un viaje compartido');
    const audio = historia.querySelector('audio');
    expect(audio).toHaveAttribute('preload', 'none');
    expect(audio).not.toHaveAttribute('autoplay');
    expect(audio.play).not.toHaveBeenCalled();
    fireEvent.click(within(historia).getByRole('button', { name: 'Reproducir Escuchar este viaje' }));
    await within(historia).findByRole('button', { name: 'Pausar Escuchar este viaje' });
    fireEvent.change(within(historia).getByRole('slider'), { target: { value: '12' } });
    expect(audio.currentTime).toBe(12);
    if (modo === 'Escape') fireEvent(historia, new Event('cancel', { cancelable: true }));
    else fireEvent.click(within(historia).getByRole('button', { name: modo }));
    expect(audio.paused).toBe(true); expect(audio).not.toBeInTheDocument(); expect(abrir).toHaveFocus();
    fireEvent.click(abrir);
    const nuevo = screen.getByRole('dialog').querySelector('audio');
    expect(nuevo).not.toBe(audio); expect(nuevo.currentTime).toBe(0); expect(nuevo.paused).toBe(true);
  });

  it('comparte exclusividad con la narración de la página y no añade audio a Rumania', async () => {
    const { historia } = abrirHistoria('Indonesia');
    const exterior = document.querySelector('.cdm-editorial audio');
    fireEvent.play(exterior);
    fireEvent.click(within(historia).getByRole('button', { name: 'Reproducir Escuchar este viaje' }));
    await within(historia).findByRole('button', { name: 'Pausar Escuchar este viaje' });
    expect(exterior.paused).toBe(true);
    const viaje = historia.querySelector('audio');
    fireEvent.play(exterior); expect(viaje.paused).toBe(true);
    fireEvent.click(within(historia).getByRole('button', { name: 'Cerrar historia' }));
    fireEvent.click(screen.getByRole('button', { name: 'Leer la historia de Un encuentro con Rumania' }));
    expect(screen.getByRole('dialog').querySelector('audio')).toBeNull();
  });

  it('ofrece el recorte completo de Rumania en una carta de archivo sin fecha confirmada', () => {
    const { historia } = abrirHistoria('Un encuentro con Rumania');
    const carta = within(historia);
    expect(historia).toHaveTextContent('Archivo sin datar: Fecha no confirmada');
    const recorte = carta.getByRole('img', { name: /Recorte completo del archivo/ });
    const enlace = carta.getByRole('link', { name: 'Abrir el recorte completo' });
    expect(enlace).toHaveAttribute('href', recorte.getAttribute('src'));
    expect(enlace).toHaveAttribute('target', '_blank');
    expect(enlace).toHaveAttribute('rel', expect.stringMatching(/\bnoopener\b/));
  });
});


describe('recorrido progresivo de la cronología', () => {
  it('mueve una sola burbuja y revela/revierte eventos sin medir layout en cada scroll', () => {
    const frames = [];
    const cancelar = vi.spyOn(window, 'cancelAnimationFrame');
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => { frames.push(callback); return frames.length; });
    vi.stubGlobal('innerHeight', 800); vi.stubGlobal('scrollY', 0);
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const desconectar = vi.fn();
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() { desconectar(); } });
    const layout = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function () {
      let top = 0; let height = 0;
      if (this.classList.contains('cdm-trayectoria__recorrido')) { top = 1000; height = 5300; }
      if (this.classList.contains('cdm-trayectoria__marca')) {
        const ids = ['china', 'tailandia', 'singapur', 'indonesia', 'malasia', 'paris', 'estambul', 'egipto', 'israel', 'rumania'];
        top = 1196 + ids.indexOf(this.closest('[data-cdm-evento]').dataset.cdmEvento) * 500; height = 8;
      }
      return { top: top - window.scrollY, height, left: 0, right: 0, bottom: top - window.scrollY + height, width: 0 };
    });
    const { container, unmount } = render(<_TrayectoriaCiudadanos />);
    const linea = container.querySelector('.cdm-trayectoria__recorrido');
    const burbuja = container.querySelector('[data-cdm-burbuja]');
    const ejecutar = () => act(() => frames.at(-1)(0));
    ejecutar();
    expect(container.querySelectorAll('[data-cdm-burbuja]')).toHaveLength(1);
    expect(linea.querySelectorAll('[data-recorrido="true"]')).toHaveLength(0);
    const medidasIniciales = layout.mock.calls.length;
    vi.stubGlobal('scrollY', 2000); fireEvent.scroll(window); ejecutar();
    expect(linea.querySelectorAll('[data-recorrido="true"]')).toHaveLength(3);
    expect(linea).toHaveAttribute('data-tone', 'blue');
    expect(burbuja.style.transform).toContain('1400.00px');
    expect(layout.mock.calls).toHaveLength(medidasIniciales);
    vi.stubGlobal('scrollY', 7000); fireEvent.scroll(window); ejecutar();
    expect(linea.querySelectorAll('[data-recorrido="true"]')).toHaveLength(10);
    expect(burbuja.style.transform).toContain('5300.00px');
    vi.stubGlobal('scrollY', 0); fireEvent.scroll(window); ejecutar();
    expect(linea.querySelectorAll('[data-recorrido="true"]')).toHaveLength(0);
    expect(burbuja.style.transform).toContain('0.00px');
    fireEvent.scroll(window); const ultimoFrame = frames.length; unmount();
    expect(cancelar).toHaveBeenCalledWith(ultimoFrame); expect(desconectar).toHaveBeenCalledOnce();
  });
  it('mantiene todos los eventos sin estados apagados al preferir movimiento reducido', () => {
    const frames = []; let cambiar;
    const media = { matches: true, addEventListener: vi.fn((_tipo, callback) => { cambiar = callback; }), removeEventListener: vi.fn() };
    vi.stubGlobal('matchMedia', () => media);
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => { frames.push(callback); return frames.length; });
    const { container, unmount } = render(<_TrayectoriaCiudadanos />);
    act(() => frames.at(-1)(0));
    const linea = container.querySelector('.cdm-trayectoria__recorrido');
    expect(linea).not.toHaveAttribute('data-scroll-ready');
    expect(linea.querySelectorAll('[data-recorrido="false"]')).toHaveLength(0);
    expect(linea.querySelectorAll('[data-cdm-evento]')).toHaveLength(10);
    media.matches = false; act(() => { cambiar(); frames.at(-1)(0); });
    expect(linea).toHaveAttribute('data-scroll-ready');
    media.matches = true; act(() => { cambiar(); frames.at(-1)(0); });
    expect(linea).not.toHaveAttribute('data-scroll-ready');
    expect(linea.querySelectorAll('[data-recorrido]')).toHaveLength(0);
    unmount(); expect(media.removeEventListener).toHaveBeenCalledWith('change', expect.any(Function));
  });
});
