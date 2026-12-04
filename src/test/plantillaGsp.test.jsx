import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import _PlantillaGsp from '../catalog-pro/plantillas/gsp/PlantillaGsp';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CONTACTO, EMPRESA, SERVICIOS } from '../catalog-pro/plantillas/gsp/contenido';
import { FASES, fasesDeProgreso, progresoDeScroll, ALTO_HEADER_PX } from '../catalog-pro/plantillas/gsp/gspHeroFases';
import { VIDEO_HERO } from '../catalog-pro/plantillas/gsp/GspHeroPozo';

const pintar = (settings = { whatsapp: '+58 412 555 01 02' }) => render(<_PlantillaGsp settings={settings} />);

beforeEach(() => {
  window.history.replaceState({}, '', '/');
  window.scrollTo = vi.fn();
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('plantilla gsp: inicio', () => {
  it('lleva cp-root y muestra el hero con la experiencia como h1', () => {
    const { container } = pintar();
    expect(container.firstChild.className).toContain('cp-root');
    expect(container.firstChild.className).toContain('plantilla-gsp');
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1.textContent).toBe('Más de 20 años de experiencia');
    expect(screen.getByText(EMPRESA.bajada)).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('destaca Fausto inmediatamente después del hero', () => {
    pintar();
    const hero = document.querySelector('.gsp-hero');
    const fausto = document.getElementById('fausto');
    expect(hero.nextElementSibling).toBe(fausto);
    expect(fausto.nextElementSibling.className).toBe('gsp-franja');
    expect(within(hero).getByRole('link', { name: 'Conocer Fausto Valve' }).getAttribute('href')).toBe('#fausto');
    expect(document.getElementById('contacto').classList.contains('cp-root')).toBe(true);
  });

  it('lista los 5 servicios con enlace real ?servicio=<slug>', () => {
    pintar();
    const seccion = document.getElementById('servicios');
    for (const s of SERVICIOS) {
      const a = within(seccion).getByRole('link', { name: s.titulo });
      expect(a.getAttribute('href')).toBe(`/?servicio=${s.slug}`);
    }
    expect(SERVICIOS).toHaveLength(5);
  });

  it('muestra las cifras antes de abrir el detalle mensual', () => {
    pintar();
    expect(screen.getByText('+20', { exact: false })).toBeTruthy();
    expect(screen.getByText('+358', { exact: false })).toBeTruthy();
    const detalle = screen.getByText('Ver producción mensual del caso');
    expect(detalle.parentElement.open).toBe(false);
    fireEvent.click(detalle);
    expect(detalle.parentElement.open).toBe(true);
    const tabla = document.querySelector('.gsp-detalles table');
    expect(tabla).toBeTruthy();
    expect(tabla.querySelectorAll('tbody tr')).toHaveLength(8);
    for (const svg of document.querySelectorAll('svg.gsp-grafico__svg')) expect(svg.querySelector('desc').textContent).toMatch(/mes 3/);
  });
});

describe('plantilla gsp: ficha Fausto', () => {
  it('abre la ficha directa, permite descargar e imprimir y vuelve a Fausto', () => {
    window.history.replaceState({}, '', '/?tenant=gsptecnole&servicio=ficha-fausto');
    const imprimir = vi.spyOn(window, 'print').mockImplementation(() => {});
    pintar();
    expect(screen.getByRole('heading', { level: 1, name: 'Fausto Valve' })).toBeTruthy();
    expect(screen.getByText('300 psi')).toBeTruthy();
    expect(screen.getByText('5.000 ft')).toBeTruthy();
    expect(screen.getByText('Mensual', { exact: true })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Seguimiento mensual' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Descargar PDF' }).getAttribute('download')).toBe('fausto-valve-ficha-tecnica.pdf');
    fireEvent.click(screen.getByRole('button', { name: 'Imprimir / Guardar PDF' }));
    expect(imprimir).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('link', { name: 'Volver a Fausto Valve' }));
    expect(window.location.search).toBe('?tenant=gsptecnole');
    expect(window.location.hash).toBe('#fausto');
    expect(document.activeElement.id).toBe('fausto-h');
  });

  it('preselecciona Fausto en contacto desde la portada y la ficha', () => {
    pintar();
    const solicitar = () => fireEvent.click(screen.getByRole('link', { name: 'Solicitar evaluación técnica' }));
    solicitar();
    const servicio = screen.getByLabelText('Servicio de interés');
    expect(servicio.value).toBe('Fausto Valve');
    expect(document.activeElement.id).toBe('contacto-h');
    fireEvent.change(servicio, { target: { value: SERVICIOS[0].titulo } });
    solicitar();
    expect(servicio.value).toBe('Fausto Valve');
    fireEvent.click(screen.getByRole('link', { name: 'Consultar ficha técnica' }));
    expect(document.activeElement.id).toBe('gsp-h1');
    solicitar();
    expect(window.location.search).toBe('?interes=fausto');
    expect(screen.getByLabelText('Servicio de interés').value).toBe('Fausto Valve');
  });
});

describe('plantilla gsp: detalle', () => {
  it('con ?servicio=<slug> muestra el detalle, y el clic navega con pushState y atras vuelve', () => {
    pintar();
    const s = SERVICIOS[2];
    const a = within(document.getElementById('servicios')).getByRole('link', { name: s.titulo });
    fireEvent.click(a);
    expect(window.location.search).toBe(`?servicio=${s.slug}`);
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1.textContent).toBe(s.titulo);
    expect(document.activeElement).toBe(h1);
    expect(screen.queryByText('Más de 20 años de experiencia')).toBeNull();
    expect(screen.getByRole('heading', { level: 2, name: 'Otros servicios' })).toBeTruthy();
    expect(document.querySelector('footer')).toBeTruthy();
    expect(document.querySelector('header')).toBeTruthy();
    expect(document.getElementById('gsp-servicio').value).toBe(s.titulo);
    act(() => { window.history.replaceState({}, '', '/'); window.dispatchEvent(new PopStateEvent('popstate')); });
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Más de 20 años de experiencia');
  });

  it('el clic con ctrl no se intercepta (abre pestana normal)', () => {
    pintar();
    const a = within(document.getElementById('servicios')).getByRole('link', { name: SERVICIOS[0].titulo });
    const hecho = fireEvent.click(a, { ctrlKey: true });
    expect(hecho).toBe(true); // no se hizo preventDefault
    expect(window.location.search).toBe('');
  });

  it('entrando directo con ?servicio=<slug> valido', () => {
    window.history.replaceState({}, '', `/?servicio=${SERVICIOS[0].slug}`);
    pintar();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(SERVICIOS[0].titulo);
  });

  it('slug invalido vuelve al inicio', () => {
    window.history.replaceState({}, '', '/?servicio=no-existe');
    pintar();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Más de 20 años de experiencia');
  });
});

describe('plantilla gsp: formulario de contacto', () => {
  it('con obligatorios vacios no abre nada y marca el error', () => {
    const abrir = vi.spyOn(window, 'open').mockImplementation(() => null);
    pintar();
    fireEvent.click(screen.getByRole('button', { name: 'Enviar por WhatsApp' }));
    expect(abrir).not.toHaveBeenCalled();
    const nombre = document.getElementById('gsp-nombre');
    expect(nombre.getAttribute('aria-invalid')).toBe('true');
    expect(nombre.getAttribute('aria-describedby')).toBe('gsp-nombre-e');
    expect(document.getElementById('gsp-nombre-e').textContent).toMatch(/nombre/i);
    expect(document.getElementById('gsp-mensaje').getAttribute('aria-invalid')).toBe('true');
  });

  it('arma el link wa.me con el numero de settings.whatsapp y el texto codificado', () => {
    const abrir = vi.spyOn(window, 'open').mockImplementation(() => null);
    pintar();
    fireEvent.change(document.getElementById('gsp-nombre'), { target: { value: 'Ana Pérez' } });
    fireEvent.change(document.getElementById('gsp-empresa'), { target: { value: 'Petrolera Sur' } });
    fireEvent.change(document.getElementById('gsp-servicio'), { target: { value: SERVICIOS[3].titulo } });
    fireEvent.change(document.getElementById('gsp-mensaje'), { target: { value: 'Necesito una cotización.' } });
    const boton = screen.getByRole('button', { name: 'Enviar por WhatsApp' });
    fireEvent.click(boton);
    fireEvent.click(boton); // sin doble envio
    expect(abrir).toHaveBeenCalledTimes(1);
    const [url, destino] = abrir.mock.calls[0];
    const texto = 'Hola, soy Ana Pérez de Petrolera Sur.\nServicio de interés: ' + SERVICIOS[3].titulo + '.\nNecesito una cotización.';
    expect(url).toBe(`https://wa.me/584125550102?text=${encodeURIComponent(texto)}`);
    expect(destino).toBe('_blank');
  });

  it('sin settings.whatsapp usa el numero de CONTACTO', () => {
    const abrir = vi.spyOn(window, 'open').mockImplementation(() => null);
    pintar({});
    fireEvent.change(document.getElementById('gsp-nombre'), { target: { value: 'Luis' } });
    fireEvent.change(document.getElementById('gsp-mensaje'), { target: { value: 'Hola' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar por WhatsApp' }));
    expect(abrir.mock.calls[0][0].startsWith(`https://wa.me/${CONTACTO.whatsapp}?text=`)).toBe(true);
  });

  it('el horario no se muestra si es null y el telefono es tel:', () => {
    pintar();
    expect(screen.queryByText('Horario')).toBeNull();
    expect(document.querySelector('a[href^="tel:"]')).toBeTruthy();
    expect(document.querySelector('a[href^="mailto:"]')).toBeTruthy();
  });
});

describe('plantilla gsp: correcciones de auditoria', () => {
  it('numero de WhatsApp: con 0 adelante o corto cae al de CONTACTO', () => {
    const abrir = vi.spyOn(window, 'open').mockImplementation(() => null);
    pintar({ whatsapp: '0412 555 0102' });
    fireEvent.change(document.getElementById('gsp-nombre'), { target: { value: 'Luis' } });
    fireEvent.change(document.getElementById('gsp-mensaje'), { target: { value: 'Hola' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar por WhatsApp' }));
    expect(abrir.mock.calls[0][0].startsWith(`https://wa.me/${CONTACTO.whatsapp}?text=`)).toBe(true);
  });

  it('el aviso trae un enlace con el mismo wa.me por si la ventana se bloquea, y el boton no se deshabilita', () => {
    const abrir = vi.spyOn(window, 'open').mockImplementation(() => null);
    pintar();
    fireEvent.change(document.getElementById('gsp-nombre'), { target: { value: 'Ana' } });
    fireEvent.change(document.getElementById('gsp-mensaje'), { target: { value: 'Hola' } });
    const boton = screen.getByRole('button', { name: 'Enviar por WhatsApp' });
    boton.focus();
    fireEvent.click(boton);
    const enlace = document.querySelector('.gsp-aviso a');
    expect(enlace.getAttribute('href')).toBe(abrir.mock.calls[0][0]);
    expect(boton.disabled).toBe(false);
    expect(boton.getAttribute('aria-disabled')).toBe('true');
  });

  it('Escape cierra el menu movil y devuelve el foco al boton', () => {
    pintar();
    const btn = screen.getByRole('button', { name: 'Menú' });
    fireEvent.click(btn);
    expect(btn.getAttribute('aria-expanded')).toBe('true');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(btn.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(btn);
  });

  it('el detalle cambia el titulo del documento y al volver se restaura; volver lleva a #servicios', () => {
    document.title = 'Base';
    pintar();
    fireEvent.click(within(document.getElementById('servicios')).getByRole('link', { name: SERVICIOS[1].titulo }));
    expect(document.title).toBe(`${SERVICIOS[1].titulo} — GSP Tecnole`);
    const volver = screen.getByRole('link', { name: 'Volver a todos los servicios' });
    expect(volver.getAttribute('href')).toBe('/#servicios');
    fireEvent.click(volver);
    expect(document.title).toBe('Base');
    expect(window.location.search).toBe('');
    expect(window.location.hash).toBe('#servicios');
  });

  it('no hay main anidado y el logo en el inicio no empuja historial', () => {
    pintar();
    expect(document.querySelector('main')).toBeNull();
    expect(document.getElementById('gsp-principal')).toBeTruthy();
    const antes = window.history.length;
    fireEvent.click(screen.getByRole('link', { name: /GSP Tecnole, inicio/ }));
    expect(window.history.length).toBe(antes);
  });
});

describe('plantilla gsp: hero guiado por el scroll', () => {
  const mm = (reduce, corto = false) => vi.fn().mockImplementation((q) => ({
    matches: (reduce && q.includes('prefers-reduced-motion')) || (corto && q.includes('max-height')), media: q,
    addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {},
  }));
  const ALTO = 1920; // seccion alta
  const VH = 800;
  // top de la seccion para un progreso dado (escenario sticky de VH - header)
  const topPara = (p) => ALTO_HEADER_PX - p * (ALTO - (VH - ALTO_HEADER_PX));
  let top;
  const orig = {};
  beforeEach(() => {
    Object.assign(orig, { alto: window.innerHeight, raf: window.requestAnimationFrame, caf: window.cancelAnimationFrame });
    window.matchMedia = mm(false);
    window.innerHeight = VH;
    window.requestAnimationFrame = (cb) => { cb(0); return 1; };
    window.cancelAnimationFrame = () => {};
    top = topPara(0);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function rect() {
      return this.classList.contains('gsp-hero') ? { top, height: ALTO, bottom: top + ALTO, left: 0, right: 0, width: 0, x: 0, y: top } : { top: 0, height: 0, bottom: 0, left: 0, right: 0, width: 0, x: 0, y: 0 };
    });
  });
  afterEach(() => {
    delete window.matchMedia;
    window.innerHeight = orig.alto;
    window.requestAnimationFrame = orig.raf;
    window.cancelAnimationFrame = orig.caf;
  });

  const hero = () => document.querySelector('.gsp-hero');
  const p = () => Number(hero().style.getPropertyValue('--p'));

  it('el h1 y la bajada estan en el DOM desde el primer render, sin aria-hidden; la torre es decorativa', () => {
    pintar();
    expect(hero().className).toContain('gsp-hero--scroll');
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1.textContent).toBe('Más de 20 años de experiencia');
    expect(h1.closest('[aria-hidden]')).toBeNull();
    expect(screen.getByText(EMPRESA.bajada).closest('[aria-hidden]')).toBeNull();
    expect(document.querySelector('.gsp-pozo').getAttribute('aria-hidden')).toBe('true');
  });

  it('--p se calcula con el scroll (rect mockeado) y se rebobina al volver', () => {
    pintar();
    expect(p()).toBe(0);
    top = topPara(0.5);
    act(() => { window.dispatchEvent(new Event('scroll')); });
    expect(p()).toBeCloseTo(0.5, 3);
    top = topPara(1);
    act(() => { window.dispatchEvent(new Event('scroll')); });
    expect(p()).toBe(1);
    top = topPara(0.25);
    act(() => { window.dispatchEvent(new Event('scroll')); });
    expect(p()).toBeCloseTo(0.25, 3);
  });

  it('el foco en un CTA con p bajo lleva el scroll al final; con p alto no', () => {
    const scrollTo = vi.fn();
    window.scrollTo = scrollTo;
    pintar();
    act(() => { screen.getByRole('link', { name: 'Conocer Fausto Valve' }).focus(); });
    expect(scrollTo).toHaveBeenCalledTimes(1);
    const destino = scrollTo.mock.calls[0][1];
    expect(destino).toBeCloseTo(window.scrollY + (top - ALTO_HEADER_PX) + (ALTO - (VH - ALTO_HEADER_PX)), 0);
    scrollTo.mockClear();
    top = topPara(0.97);
    act(() => { window.dispatchEvent(new Event('scroll')); });
    act(() => { screen.getByRole('link', { name: 'Contactar' }).focus(); });
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('el enlace Saltar animacion lleva al final', () => {
    const scrollTo = vi.fn();
    window.scrollTo = scrollTo;
    pintar();
    fireEvent.click(screen.getByRole('link', { name: 'Saltar animación' }));
    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(scrollTo.mock.calls[0][1]).toBeCloseTo(window.scrollY + (top - ALTO_HEADER_PX) + (ALTO - (VH - ALTO_HEADER_PX)), 0);
  });

  it('las acciones no reciben clics hasta que el texto se ve (clase gsp-hero--texto)', () => {
    pintar();
    expect(hero().className).not.toContain('gsp-hero--texto');
    top = topPara(0.85);
    act(() => { window.dispatchEvent(new Event('scroll')); });
    expect(hero().className).toContain('gsp-hero--texto');
    top = topPara(0.3);
    act(() => { window.dispatchEvent(new Event('scroll')); });
    expect(hero().className).not.toContain('gsp-hero--texto');
    const css = readFileSync(resolve(__dirname, '../catalog-pro/plantillas/gsp/gsp.css'), 'utf8');
    expect(css).toContain('.gsp-hero--scroll:not(.gsp-hero--texto) .gsp-hero__acciones { pointer-events: none; }');
  });

  it('con alto chico (max-height: 600px) se apaga el modo scroll y queda el estado final', () => {
    window.matchMedia = mm(false, true);
    pintar();
    expect(hero().className).toContain('gsp-hero--listo');
    expect(hero().className).not.toContain('gsp-hero--scroll');
  });

  it('con prefers-reduced-motion queda en estado final y sin seccion alta', () => {
    window.matchMedia = mm(true);
    pintar();
    expect(hero().className).toContain('gsp-hero--listo');
    expect(hero().className).not.toContain('gsp-hero--scroll');
    expect(screen.queryByRole('link', { name: 'Saltar animación' })).toBeNull();
  });

  it('con ?servicio= no hay hero y al volver al inicio queda en estado final', () => {
    window.history.replaceState({}, '', `/?servicio=${SERVICIOS[0].slug}`);
    pintar();
    expect(hero()).toBeNull();
    act(() => { window.history.replaceState({}, '', '/'); window.dispatchEvent(new PopStateEvent('popstate')); });
    expect(hero().className).toContain('gsp-hero--listo');
  });

  it('con #ancla en la URL queda en estado final', () => {
    window.history.replaceState({}, '', '/#contacto');
    pintar();
    expect(hero().className).toContain('gsp-hero--listo');
  });

  it('con la intro, la escena es el video: mudo, sin autoplay, loop ni controles, con la fuente de escritorio', () => {
    pintar();
    const video = document.querySelector('.gsp-hero video');
    expect(video).toBeTruthy();
    expect(video.muted).toBe(true);
    expect(video.hasAttribute('autoplay')).toBe(false);
    expect(video.hasAttribute('loop')).toBe(false);
    expect(video.hasAttribute('controls')).toBe(false);
    // Sin <source media>: el que no coincide dispara error y React lo sube al onError del video.
    expect(video.querySelectorAll('source')).toHaveLength(0);
    expect(video.getAttribute('src')).toBe(VIDEO_HERO.src);
  });

  it('en telefono el video es el vertical', () => {
    window.matchMedia = vi.fn().mockImplementation((q) => ({
      matches: q.includes('max-width: 700px'), media: q,
      addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {},
    }));
    pintar();
    expect(document.querySelector('.gsp-hero video').getAttribute('src')).toBe(VIDEO_HERO.srcMovil);
  });

  it('sin la intro (reduced-motion) no se carga el video: queda la escena SVG en estado final', () => {
    window.matchMedia = mm(true);
    pintar();
    expect(document.querySelector('video')).toBeNull();
    expect(document.querySelector('.gsp-pozo svg')).toBeTruthy();
  });

  it('la foto de campo esta en una franja debajo del hero, con su alt', () => {
    pintar();
    const franja = document.querySelector('.gsp-franja img');
    expect(franja.getAttribute('alt')).toMatch(/Operario de GSP Tecnole/);
    expect(hero().contains(franja)).toBe(false);
  });
});

describe('plantilla gsp: mapeo puro de fases', () => {
  it('progresoDeScroll: 0 al inicio, 1 al final, y 1 si la seccion no es mas alta que el escenario', () => {
    expect(progresoDeScroll(72, 1920, 728)).toBe(0);
    expect(progresoDeScroll(72 - (1920 - 728), 1920, 728)).toBe(1);
    expect(progresoDeScroll(0, 700, 728)).toBe(1);
  });

  it('fasesDeProgreso respeta los tramos pedidos', () => {
    const f0 = fasesDeProgreso(0);
    expect(f0).toMatchObject({ chorro: 0, tinta: 0, h1: 0, bajada: 0, fondoPapel: 1, deslizar: 1 });
    expect(fasesDeProgreso(0.2).chorro).toBeCloseTo(0.5, 5);
    expect(fasesDeProgreso(0.35).chorro).toBe(1);
    expect(fasesDeProgreso(0.5).tinta).toBeCloseTo(15 / 35, 5);
    expect(fasesDeProgreso(0.7).fondoPapel).toBe(0);
    expect(fasesDeProgreso(0.7).h1).toBe(0);
    expect(fasesDeProgreso(0.8).h1).toBeCloseTo(0.5, 5);
    expect(fasesDeProgreso(0.88).h1).toBe(1);
    expect(fasesDeProgreso(0.95).bajada).toBe(1);
    expect(fasesDeProgreso(1).torreOpacidad).toBeCloseTo(0.28, 5);
    expect(fasesDeProgreso(0.08).deslizar).toBe(0);
  });

  it('gsp.css usa los mismos tramos que gspHeroFases.js', () => {
    const css = readFileSync(resolve(__dirname, '../catalog-pro/plantillas/gsp/gsp.css'), 'utf8');
    for (const k of ['chorro', 'tinta', 'fondo', 'torre', 'h1', 'bajada', 'deslizar']) {
      const [a, b] = FASES[k];
      const nombre = k === 'deslizar' ? 'desl' : k;
      expect(css).toContain(`--t-${nombre}: clamp(0, calc((var(--p) - ${a.toFixed(2)}) / ${(b - a).toFixed(2)}), 1)`);
    }
  });
});
