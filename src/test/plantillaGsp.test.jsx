import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import _PlantillaGsp from '../catalog-pro/plantillas/gsp/PlantillaGsp';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CONTACTO, EMPRESA, SERVICIOS } from '../catalog-pro/plantillas/gsp/contenido';
import { CLAVE_INTRO_VISTA, TITULO_EN_S, VIDEO_HERO } from '../catalog-pro/plantillas/gsp/GspHeroPozo';

const pintar = (settings = { whatsapp: '+58 412 555 01 02' }) => render(<_PlantillaGsp settings={settings} />);
const preferencias = () => screen.getByRole('button', { name: 'Preferencias' });
const pausa = () => screen.getByRole('button', { name: 'Pausar animaciones' });
const abrirPreferencias = () => fireEvent.click(preferencias());

beforeEach(() => {
  window.history.replaceState({}, '', '/');
  window.scrollTo = vi.fn();
  window.sessionStorage.clear();
  window.sessionStorage.setItem(CLAVE_INTRO_VISTA, '1');
  window.localStorage.removeItem('dico-pop-quieto');
  // jsdom no implementa play(): el hero lo pide al montar la intro.
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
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
    expect(hero.nextElementSibling.firstElementChild).toBe(fausto);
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

describe('plantilla gsp: preferencias', () => {
  it('empieza cerrado y Escape devuelve el foco al botón', () => {
    pintar();
    const boton = preferencias();
    const panel = document.getElementById(boton.getAttribute('aria-controls'));
    expect(boton.getAttribute('aria-expanded')).toBe('false');
    expect(panel.hidden).toBe(true);
    abrirPreferencias();
    expect(boton.getAttribute('aria-expanded')).toBe('true');
    expect(panel.hidden).toBe(false);
    pausa().focus();
    fireEvent.keyDown(pausa(), { key: 'Escape' });
    expect(panel.hidden).toBe(true);
    expect(document.activeElement).toBe(boton);
  });

  it('conserva el estado de música de DICO al cerrar y reabrir', () => {
    pintar();
    abrirPreferencias();
    const musica = screen.getByRole('button', { name: 'Música' });
    const estado = musica.getAttribute('aria-pressed');
    const alternado = estado === 'true' ? 'false' : 'true';
    fireEvent.click(musica);
    expect(musica.getAttribute('aria-pressed')).toBe(alternado);
    expect(localStorage.getItem('cp_music')).toBe(alternado === 'true' ? 'on' : 'off');
    fireEvent.click(preferencias());
    expect(screen.queryByRole('button', { name: 'Música' })).toBeNull();
    abrirPreferencias();
    expect(screen.getByRole('button', { name: 'Música' }).getAttribute('aria-pressed')).toBe(alternado);
    fireEvent.click(musica);
  });

  it('con catalog_music desactivada solo ofrece la pausa de animaciones', () => {
    pintar({ catalog_music: false });
    abrirPreferencias();
    expect(screen.queryByRole('button', { name: 'Música' })).toBeNull();
    expect(pausa()).toBeTruthy();
  });
});

describe('plantilla gsp: footer', () => {
  it('reutiliza los datos de contacto y legales de GSP', () => {
    pintar();
    const footer = within(screen.getByRole('contentinfo'));
    expect(footer.getByRole('img', { name: EMPRESA.nombre })).toBeTruthy();
    expect(footer.getByText(EMPRESA.rubro)).toBeTruthy();
    expect(footer.getByRole('link', { name: 'WhatsApp' }).getAttribute('href')).toBe('https://wa.me/584125550102');
    expect(footer.getByRole('link', { name: '+584125550102' }).getAttribute('href')).toBe('https://wa.me/584125550102');
    expect(footer.getByRole('link', { name: CONTACTO.telefono }).getAttribute('href')).toBe('tel:+582824256990');
    expect(footer.getByText(CONTACTO.direccion)).toBeTruthy();
    expect(footer.getByRole('link', { name: CONTACTO.email }).getAttribute('href')).toBe(`mailto:${CONTACTO.email}`);
    expect(footer.getByRole('link', { name: 'Instagram' }).getAttribute('href')).toBe(`https://www.instagram.com/${EMPRESA.instagram}/`);
    expect(footer.getByText(EMPRESA.razonSocial)).toBeTruthy();
    expect(footer.getByText(`· RIF ${EMPRESA.rif}`)).toBeTruthy();
    expect(footer.queryByRole('button', { name: 'Música' })).toBeNull();
  });

  it.each([undefined, 'inválido'])('usa el WhatsApp de GSP cuando el del tenant es %s', (whatsapp) => {
    pintar({ whatsapp });
    const footer = within(screen.getByRole('contentinfo'));
    const href = 'https://wa.me/' + CONTACTO.whatsapp;
    expect(footer.getByRole('link', { name: 'WhatsApp' }).getAttribute('href')).toBe(href);
    expect(footer.getByRole('link', { name: CONTACTO.whatsappVisible }).getAttribute('href')).toBe(href);
  });

  it('enlaza la ficha técnica desde el pie sin perder el tenant', () => {
    window.history.replaceState({}, '', '/?tenant=gsptecnole');
    pintar();
    const enlace = within(screen.getByRole('contentinfo')).getByRole('link', { name: /Ficha técnica/ });
    expect(enlace.getAttribute('href')).toBe('/?tenant=gsptecnole&servicio=ficha-fausto');
    fireEvent.click(enlace);
    expect(document.activeElement.id).toBe('gsp-h1');
  });

  it.each([
    [SERVICIOS[0].slug, 'Servicios', 'servicios'],
    [SERVICIOS[0].slug, 'Equipo', 'equipo'],
    ['ficha-fausto', 'Fausto Valve', 'fausto'],
    ['ficha-fausto', /^(Contacto|Contactar con GSP)$/, 'contacto'],
    [null, /^(Contacto|Contactar con GSP)$/, 'contacto'],
  ])('desde %s, %s conserva el tenant y enfoca su destino', (slug, nombre, ancla) => {
    window.history.replaceState({}, '', `/?tenant=gsptecnole${slug ? `&servicio=${slug}` : ''}`);
    pintar();
    const enlace = within(screen.getByRole('contentinfo')).getByRole('link', { name: nombre });
    expect(enlace.getAttribute('href')).toBe(`/?tenant=gsptecnole#${ancla}`);
    fireEvent.click(enlace);
    expect(window.location.search).toBe('?tenant=gsptecnole');
    expect(window.location.hash).toBe(`#${ancla}`);
    expect(document.activeElement.id).toBe(`${ancla}-h`);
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

describe('plantilla gsp: hero con intro automatica', () => {
  const mm = (reduce, movil = false) => vi.fn().mockImplementation((q) => ({
    matches: (reduce && q.includes('prefers-reduced-motion')) || (movil && q.includes('max-width: 700px')), media: q,
    addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {},
  }));
  beforeEach(() => {
    window.matchMedia = mm(false);
    window.sessionStorage.removeItem(CLAVE_INTRO_VISTA);
  });
  afterEach(() => { delete window.matchMedia; vi.useRealTimers(); });

  const hero = () => document.querySelector('.gsp-hero');
  const video = () => document.querySelector('.gsp-hero video');
  const imagenFinal = () => document.querySelector('.gsp-pozo img');
  const saltar = () => screen.queryByRole('button', { name: 'Saltar intro' });
  const enSegundo = (s) => {
    Object.defineProperty(video(), 'currentTime', { configurable: true, value: s });
    fireEvent.timeUpdate(video());
  };
  const esFinal = () => {
    expect(video()).toBeNull();
    expect(imagenFinal()).toBeTruthy();
    expect(hero().className).toContain('gsp-hero--listo');
    expect(hero().className).not.toContain('gsp-hero--intro');
    expect(saltar()).toBeNull();
    expect(document.querySelector('.plantilla-gsp [inert]')).toBeNull();
    expect(document.querySelector('.gsp-salto').hidden).toBe(false);
  };

  it('el h1 y la bajada estan en el DOM desde el primer render, sin aria-hidden; la escena es decorativa', () => {
    pintar();
    expect(hero().className).toContain('gsp-hero--intro');
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1.textContent).toBe('Más de 20 años de experiencia');
    expect(h1.closest('[aria-hidden]')).toBeNull();
    expect(screen.getByText(EMPRESA.bajada).closest('[aria-hidden]')).toBeNull();
    expect(document.querySelector('.gsp-pozo').getAttribute('aria-hidden')).toBe('true');
  });

  it('el video arranca solo: autoplay, mudo, inline, sin loop ni controles, fuente de escritorio y poster del primer cuadro', () => {
    pintar();
    const v = video();
    expect(v).toBeTruthy();
    expect(v.hasAttribute('autoplay')).toBe(true);
    expect(v.muted).toBe(true);
    expect(v.hasAttribute('playsinline')).toBe(true);
    expect(v.getAttribute('preload')).toBe('auto');
    expect(v.hasAttribute('loop')).toBe(false);
    expect(v.hasAttribute('controls')).toBe(false);
    // Sin <source media>: el que no coincide dispara error y React lo sube al onError del video.
    expect(v.querySelectorAll('source')).toHaveLength(0);
    expect(v.getAttribute('src')).toBe(VIDEO_HERO.src);
    expect(v.getAttribute('poster')).toBe(VIDEO_HERO.poster);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
  });

  it('en telefono el video y el poster son los verticales', () => {
    window.matchMedia = mm(false, true);
    pintar();
    expect(video().getAttribute('src')).toBe(VIDEO_HERO.srcMovil);
    expect(video().getAttribute('poster')).toBe(VIDEO_HERO.posterMovil);
  });

  it('cruzar el breakpoint no cambia la fuente ni el cuadro de una intro en curso', () => {
    pintar();
    const original = video();
    window.matchMedia = mm(false, true);
    enSegundo(7);
    expect(video()).toBe(original);
    expect(video().getAttribute('src')).toBe(VIDEO_HERO.src);
    expect(video().getAttribute('poster')).toBe(VIDEO_HERO.poster);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(1);
    fireEvent.ended(video());
    esFinal();
    expect(imagenFinal().getAttribute('src')).toBe(VIDEO_HERO.final);
  });

  it('el texto se oculta al inicio y entra cuando el video llega al negro', () => {
    pintar();
    expect(TITULO_EN_S).toBe(6.45);
    expect(hero().className).not.toContain('gsp-hero--texto');
    act(() => { enSegundo(3); });
    expect(hero().className).not.toContain('gsp-hero--texto');
    act(() => { enSegundo(6.5); });
    expect(hero().className).toContain('gsp-hero--texto');
    // sigue el video y el boton hasta que termina
    expect(video()).toBeTruthy();
    expect(saltar()).toBeTruthy();
  });

  it('al terminar se desmonta el video, con el cuadro ya cargado y el texto en la misma transición', () => {
    pintar();
    const cuadro = imagenFinal();
    const titulo = screen.getByRole('heading', { level: 1 });
    enSegundo(7);
    fireEvent.ended(video());
    esFinal();
    expect(imagenFinal()).toBe(cuadro);
    expect(cuadro.getAttribute('src')).toBe(VIDEO_HERO.final);
    expect(screen.getByRole('heading', { level: 1 })).toBe(titulo);
    expect(hero().classList.contains('gsp-hero--texto')).toBe(true);
  });

  it('conserva la entrada escalonada del texto e interrumpe la transición al recibir foco', () => {
    const css = readFileSync(resolve(__dirname, '../catalog-pro/plantillas/gsp/gsp.css'), 'utf8');
    expect(css).toContain('.gsp-hero--intro.gsp-hero--texto .gsp-hero__texto:not(:focus-within) > :not(h1) { transition-duration: 500ms; transition-delay: 500ms; }');
    expect(css).toContain('.gsp-hero__texto:focus-within::before { transition: none; }');
    expect(css).toContain('translateY(var(--ds-space-4))');
    expect(css).not.toContain('gsp-hero--scroll');
    expect(css).not.toContain('var(--p)');
  });

  it('espera hasta cinco segundos si el video nunca arranca', () => {
    vi.useFakeTimers();
    pintar();
    act(() => vi.advanceTimersByTime(4999));
    expect(video()).toBeTruthy();
    act(() => vi.advanceTimersByTime(1));
    esFinal();
  });

  it('si reproduce y se congela, sale a los 16 s desde el montaje y recupera el foco', () => {
    vi.useFakeTimers();
    pintar();
    const titulo = screen.getByRole('heading', { level: 1 });
    const foco = vi.spyOn(titulo, 'focus');
    saltar().focus();
    act(() => vi.advanceTimersByTime(4000));
    fireEvent.playing(video());
    act(() => vi.advanceTimersByTime(11999));
    expect(video()).toBeTruthy();
    act(() => vi.advanceTimersByTime(1));
    esFinal();
    expect(foco).toHaveBeenCalledWith({ preventScroll: true });
    expect(document.activeElement).toBe(titulo);
  });

  it.each(['ended', 'error'])('recupera el foco en el h1 si Saltar intro lo tenía al recibir %s', (evento) => {
    vi.useFakeTimers();
    pintar();
    const titulo = screen.getByRole('heading', { level: 1 });
    const foco = vi.spyOn(titulo, 'focus');
    saltar().focus();
    fireEvent[evento](video());
    esFinal();
    expect(foco).toHaveBeenCalledWith({ preventScroll: true });
    expect(document.activeElement).toBe(titulo);
  });

  it('limpia los temporizadores y el frame al desmontar una intro en curso', () => {
    vi.useFakeTimers();
    const programar = vi.spyOn(globalThis, 'setTimeout');
    const cancelar = vi.spyOn(globalThis, 'clearTimeout');
    const cuadro = vi.spyOn(window, 'requestAnimationFrame');
    const cancelarCuadro = vi.spyOn(window, 'cancelAnimationFrame');
    const { unmount } = pintar();
    const timer = (ms) => programar.mock.results[programar.mock.calls.findIndex(([, espera]) => espera === ms)].value;
    unmount();
    expect(hero()).toBeNull();
    expect(cancelar).toHaveBeenCalledWith(timer(5000));
    expect(cancelar).toHaveBeenCalledWith(timer(16000));
    expect(cancelarCuadro).toHaveBeenCalledWith(cuadro.mock.results[0].value);
  });

  it('Saltar intro se ve durante la intro y lleva al estado final con el foco en el titulo', () => {
    pintar();
    const boton = saltar();
    expect(boton).toBeTruthy();
    expect(boton.className).toContain('gsp-saltar-intro');
    fireEvent.click(boton);
    esFinal();
    expect(imagenFinal().getAttribute('src')).toBe(VIDEO_HERO.final);
    expect(imagenFinal().getAttribute('alt')).toBe('');
    expect(document.activeElement.id).toBe('gsp-h1');
  });

  it('la intro se marca vista en la sesion: la segunda visita va directo al estado final', () => {
    pintar();
    expect(video()).toBeTruthy();
    expect(window.sessionStorage.getItem(CLAVE_INTRO_VISTA)).toBe('1');
    cleanup();
    pintar();
    esFinal();
  });

  it('si sessionStorage falla (Safari privado) la intro corre igual', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('SecurityError'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('SecurityError'); });
    pintar();
    expect(video()).toBeTruthy();
  });

  it('con prefers-reduced-motion no hay video: imagen del cuadro final y texto visible', () => {
    window.matchMedia = mm(true);
    pintar();
    esFinal();
    expect(hero().className).not.toContain('gsp-hero--texto');
    expect(imagenFinal().getAttribute('src')).toBe(VIDEO_HERO.final);
  });

  it('termina al activar reduced-motion y no se reanuda al desactivarlo', () => {
    const movimiento = new EventTarget();
    vi.spyOn(movimiento, 'removeEventListener');
    window.matchMedia.mockImplementation((q) => q.includes('prefers-reduced-motion') ? movimiento : { matches: false });
    const cambiar = (matches) => act(() => movimiento.dispatchEvent(Object.assign(new Event('change'), { matches })));
    pintar();
    cambiar(false);
    expect(video()).toBeTruthy();
    cambiar(true);
    esFinal();
    expect(movimiento.removeEventListener).toHaveBeenCalledWith('change', expect.any(Function));
    cambiar(false);
    esFinal();
  });

  it('en telefono el estado final usa el cuadro vertical', () => {
    window.matchMedia = mm(true, true);
    pintar();
    expect(imagenFinal().getAttribute('src')).toBe(VIDEO_HERO.finalMovil);
  });

  it('si play() se rechaza (iOS en modo ahorro) queda el estado final', async () => {
    HTMLMediaElement.prototype.play.mockRejectedValue(new Error('NotAllowedError'));
    await act(async () => { pintar(); });
    esFinal();
  });

  it('si el video falla queda el estado final', () => {
    pintar();
    act(() => { fireEvent.error(video()); });
    esFinal();
  });

  it('deja Preferencias y Saltar intro disponibles sin liberar la navegación al alternar música', () => {
    pintar();
    const disponibles = () => [...document.querySelectorAll(
      '.plantilla-gsp :is(a[href], button, input, select, textarea, summary, [tabindex])',
    )].filter((elemento) => !elemento.closest('[inert], [hidden]'));
    const nombresDisponibles = () => disponibles().map((el) => el.getAttribute('aria-label') || el.textContent);
    expect(nombresDisponibles()).toEqual(['Preferencias', 'Saltar intro']);
    abrirPreferencias();
    const musica = screen.getByRole('button', { name: 'Música' });
    musica.focus();
    const estado = musica.getAttribute('aria-pressed');
    fireEvent.click(musica);
    expect(musica.getAttribute('aria-pressed')).not.toBe(estado);
    expect(window.location.hash).toBe('');
    expect(window.scrollTo).not.toHaveBeenCalled();
    expect(hero().classList.contains('gsp-hero--intro')).toBe(true);
    enSegundo(7);
    expect(nombresDisponibles()).toEqual(['Preferencias', 'Música', 'Pausar animaciones', 'Saltar intro']);
    fireEvent.ended(video());
    esFinal();
    expect(document.activeElement).toBe(musica);
    fireEvent.click(musica);
    expect(musica.getAttribute('aria-pressed')).toBe(estado);
    expect(disponibles()).toContain(screen.getByRole('link', { name: 'Conocer Fausto Valve' }));
    expect(disponibles()).toContain(screen.getByRole('link', { name: 'Saltar al contenido' }));
  });

  it('la pausa muestra el cuadro final, desbloquea la página y persiste para otra sesión', () => {
    pintar();
    abrirPreferencias();
    const boton = pausa();
    boton.focus();
    fireEvent.click(boton);
    esFinal();
    expect(boton.getAttribute('aria-pressed')).toBe('true');
    expect(document.activeElement).toBe(boton);
    expect(imagenFinal().getAttribute('src')).toBe(VIDEO_HERO.final);
    expect(hero().closest('.plantilla-gsp').classList.contains('gsp-quieto')).toBe(true);
    cleanup();
    window.sessionStorage.removeItem(CLAVE_INTRO_VISTA);
    pintar();
    esFinal();
    abrirPreferencias();
    expect(pausa().getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(pausa());
    esFinal();
    expect(localStorage.getItem('dico-pop-quieto')).toBe('0');
  });

  it('con ?servicio= no hay hero y al volver al inicio queda en estado final', () => {
    window.history.replaceState({}, '', `/?servicio=${SERVICIOS[0].slug}`);
    pintar();
    expect(hero()).toBeNull();
    act(() => { window.history.replaceState({}, '', '/'); window.dispatchEvent(new PopStateEvent('popstate')); });
    expect(hero().className).toContain('gsp-hero--listo');
    expect(video()).toBeNull();
  });

  it('con #ancla en la URL queda en estado final', () => {
    window.history.replaceState({}, '', '/#contacto');
    pintar();
    esFinal();
  });

  it('un cambio de hash libera la intro y vuelve a llevar al ancla al quedar disponible', () => {
    pintar();
    const fausto = document.getElementById('fausto');
    fausto.scrollIntoView = vi.fn(() => expect(hero().classList.contains('gsp-hero--intro')).toBe(false));
    act(() => {
      window.history.replaceState({}, '', '/#fausto');
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    esFinal();
    expect(fausto.scrollIntoView).toHaveBeenCalledOnce();
    expect(document.activeElement.id).toBe('fausto-h');
  });

  it('Atrás o Adelante durante la intro libera el documento sin reiniciar el video', () => {
    pintar();
    expect(video()).toBeTruthy();
    act(() => window.dispatchEvent(new PopStateEvent('popstate')));
    esFinal();
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it('la foto de campo esta en una franja debajo del hero, con su alt', () => {
    pintar();
    const franja = document.querySelector('.gsp-franja img');
    expect(franja.getAttribute('alt')).toMatch(/Operario de GSP Tecnole/);
    expect(hero().contains(franja)).toBe(false);
  });
});
