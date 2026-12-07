import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import _PlantillaGsp from '../catalog-pro/plantillas/gsp/PlantillaGsp';
import { CONTACTO, EMPRESA, SERVICIOS } from '../catalog-pro/plantillas/gsp/contenido';
import { CLAVE_INTRO_VISTA, VIDEO_HERO } from '../catalog-pro/plantillas/gsp/GspHeroPozo';

const pintar = (settings = { whatsapp: '+58 412 555 01 02' }) => render(<_PlantillaGsp settings={settings} />);
const pausa = () => screen.getByRole('button', { name: 'Pausar animaciones' });
const elegirServicio = (s) => {
  const catalogo = within(document.getElementById('servicios'));
  fireEvent.click(catalogo.getByRole('tab', { name: s.titulo }));
  return catalogo.getByRole('link', { name: s.titulo, exact: true });
};


beforeEach(() => {
  window.history.replaceState({}, '', '/');
  window.scrollTo = vi.fn();
  window.sessionStorage.clear();
  window.sessionStorage.setItem(CLAVE_INTRO_VISTA, '1');
  window.localStorage.removeItem('dico-pop-quieto');
  // jsdom no implementa play(): el hero lo pide al montar la intro.
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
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

  it('presenta la empresa y los servicios antes de Fausto Valve', () => {
    pintar();
    const hero = document.querySelector('.gsp-hero');
    expect([...hero.nextElementSibling.children].map((elemento) => elemento.id)).toEqual(['equipo', 'servicios', 'fausto', 'contacto']);
    expect(within(hero).getByRole('link', { name: 'Ver servicios' }).getAttribute('href')).toBe('#servicios');
    expect(document.getElementById('contacto').classList.contains('cp-root')).toBe(true);
  });

  it('lista los 5 servicios con enlace real ?servicio=<slug>', () => {
    pintar();
    for (const s of SERVICIOS) {
      const a = elegirServicio(s);
      expect(a.getAttribute('href')).toBe(`/?servicio=${s.slug}`);
    }
    expect(SERVICIOS).toHaveLength(5);
  });

  it('muestra las cifras antes de abrir el detalle mensual', () => {
    pintar();
    expect(document.querySelector('.gsp-destacados').textContent).toContain('+20 BPD');
    expect(document.querySelector('.gsp-destacados').textContent).toContain('+358 MPCD');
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
  it('muestra los dos botones en la misma fila de la cabecera', () => {
    pintar();
    const controles = within(screen.getByRole('group', { name: 'Controles de reproducción' }));
    expect(controles.getByRole('button', { name: 'Música' }).closest('.gsp-header__fila')).toBeTruthy();
    expect(controles.getByRole('button', { name: 'Pausar animaciones' }).closest('.gsp-header__fila')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Preferencias' })).toBeNull();
  });

  it('mantiene la preferencia de música de DICO después de volver a montar la cabecera', () => {
    pintar();
    const musica = screen.getByRole('button', { name: 'Música' });
    const estado = musica.getAttribute('aria-pressed');
    const alternado = estado === 'true' ? 'false' : 'true';
    fireEvent.click(musica);
    expect(musica.getAttribute('aria-pressed')).toBe(alternado);
    expect(localStorage.getItem('cp_music')).toBe(alternado === 'true' ? 'on' : 'off');
    cleanup();
    pintar();
    const nuevoBoton = screen.getByRole('button', { name: 'Música' });
    expect(nuevoBoton.getAttribute('aria-pressed')).toBe(alternado);
    fireEvent.click(nuevoBoton);
  });

  it('con catalog_music desactivada solo ofrece la pausa de animaciones', () => {
    pintar({ catalog_music: false });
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
    expect(footer.queryByRole('link', { name: '+584125550102' })).toBeNull();
    expect(footer.getByRole('link', { name: CONTACTO.telefono }).getAttribute('href')).toBe('tel:+582824256990');
    expect(footer.getByText(CONTACTO.direccion)).toBeTruthy();
    expect(footer.getByRole('link', { name: 'Correo' }).getAttribute('href')).toBe(`mailto:${CONTACTO.email}`);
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
    expect(footer.queryByRole('link', { name: CONTACTO.whatsappVisible })).toBeNull();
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
    [SERVICIOS[0].slug, 'Quiénes somos', 'equipo'],
    ['ficha-fausto', 'Fausto Valve', 'fausto'],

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
    expect(screen.getByLabelText(/Ubicación o identificación del pozo/)).toBeTruthy();
    expect(document.activeElement.id).toBe('contacto-h');
    fireEvent.click(screen.getByRole('link', { name: 'Consultar ficha técnica' }));
    expect(document.activeElement.id).toBe('gsp-h1');
    solicitar();
    expect(window.location.search).toBe('?interes=fausto');
    expect(screen.getByLabelText(/Ubicación o identificación del pozo/)).toBeTruthy();
  });
});

describe('plantilla gsp: detalle', () => {
  it.each(SERVICIOS)('abre la ficha de $titulo antes de ofrecer el contacto preseleccionado', (s) => {
    pintar();
    elegirServicio(s);
    const catalogo = within(document.getElementById('servicios'));
    expect(catalogo.getByRole('link', { name: `Ver ficha técnica de ${s.titulo}`, exact: true }).getAttribute('href')).toBe(`/?servicio=${s.slug}`);
    fireEvent.click(catalogo.getByRole('link', { name: 'Ver ficha técnica', exact: true }));
    expect(window.location.search).toBe(`?servicio=${s.slug}`);
    expect(window.location.hash).toBe('');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(s.titulo);
    const ficha = within(document.querySelector('.gsp-servicio-ficha'));
    expect(ficha.getAllByRole('heading', { level: 2 }).length).toBeGreaterThanOrEqual(2);
    fireEvent.click(screen.getByRole('link', { name: 'Contactar por este servicio', exact: true }));
    expect(window.location.hash).toBe('#contacto');
    expect(document.activeElement.id).toBe('contacto-h');
    expect(screen.getByLabelText('Servicio de interés').value).toBe(s.titulo);
  });

  it('explica el principio de separación y condiciona la selección a la aplicación', () => {
    window.history.replaceState({}, '', '/?servicio=separador-de-gas-dinamico');
    pintar();
    expect(screen.getByRole('heading', { name: 'Cómo separa el gas' })).toBeTruthy();
    expect(screen.getByText(/tubo interior concéntrico/)).toBeTruthy();
    expect(screen.getByText(/La capacidad de manejo de fluidos depende del diseño/)).toBeTruthy();
  });

  it('con ?servicio=<slug> muestra el detalle, y el clic navega con pushState y atras vuelve', () => {
    pintar();
    const s = SERVICIOS[2];
    const a = elegirServicio(s);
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
    const a = elegirServicio(SERVICIOS[0]);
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

function datosCotizacion(servicio = SERVICIOS[3].titulo) {
  fireEvent.click(screen.getByRole('button', { name: 'Cotizar un servicio' }));
  fireEvent.change(screen.getByLabelText('Servicio de interés'), { target: { value: servicio } });
}

function completarContacto() {
  fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Ana Pérez' } });
  fireEvent.change(screen.getByLabelText('Empresa'), { target: { value: 'Petrolera Sur' } });
  fireEvent.change(screen.getByLabelText(/Número de teléfono/), { target: { value: '+58 400 000 0000' } });
  fireEvent.change(screen.getByLabelText('Correo'), { target: { value: 'ana@example.com' } });
}

const continuar = () => fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
const abrirWhatsapp = () => screen.getByRole('button', { name: 'Abrir WhatsApp' });

describe('plantilla gsp: formulario de contacto', () => {
  it('exige una descripción para Otro y valida los datos antes de abrir WhatsApp', () => {
    const abrir = vi.spyOn(window, 'open').mockImplementation(() => null);
    pintar();
    datosCotizacion('Otro');
    continuar();
    const detalle = screen.getByLabelText('Descripción de la consulta');
    expect(detalle.getAttribute('aria-invalid')).toBe('true');
    fireEvent.change(detalle, { target: { value: 'Necesito una cotización.' } });
    continuar();
    fireEvent.click(abrirWhatsapp());
    expect(abrir).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Nombre').getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByLabelText(/Número de teléfono/).required).toBe(false);
  });

  it('envía los datos y el servicio elegido sin pedir descripción y evita un doble envío', () => {
    const abrir = vi.spyOn(window, 'open').mockImplementation(() => null);
    pintar();
    datosCotizacion();
    expect(screen.queryByLabelText('Descripción de la consulta')).toBeNull();
    continuar();
    completarContacto();
    const boton = abrirWhatsapp();
    fireEvent.click(boton);
    fireEvent.click(boton);
    expect(abrir).toHaveBeenCalledTimes(1);
    const [url, destino] = abrir.mock.calls[0];
    const texto = 'Hola, soy Ana Pérez de Petrolera Sur.\nServicio de interés: ' + SERVICIOS[3].titulo + '.\nMi teléfono: +58 400 000 0000\nMi correo: ana@example.com';
    expect(url).toBe("https://wa.me/584125550102?text=" + encodeURIComponent(texto));
    expect(destino).toBe('_blank');
    expect(boton.disabled).toBe(false);
    expect(boton.getAttribute('aria-disabled')).toBe('true');
    expect(document.querySelector('.gsp-embudo-aviso a').getAttribute('href')).toBe(url);
  });

  it.each([undefined, '0412 555 0102'])('usa el WhatsApp de GSP cuando el número del tenant es %s', (whatsapp) => {
    const abrir = vi.spyOn(window, 'open').mockImplementation(() => null);
    pintar({ whatsapp });
    datosCotizacion();
    continuar();
    completarContacto();
    fireEvent.click(abrirWhatsapp());
    expect(abrir.mock.calls[0][0].startsWith("https://wa.me/" + CONTACTO.whatsapp + "?text=")).toBe(true);
  });

  it('conserva el paso y los datos al volver y avanzar por el historial', () => {
    pintar();
    elegirServicio(SERVICIOS[1]);
    fireEvent.click(screen.getByRole('link', { name: 'Ver ficha técnica', exact: true }));
    fireEvent.click(screen.getByRole('link', { name: 'Contactar por este servicio', exact: true }));
    continuar();
    completarContacto();
    const volverA = (url) => act(() => {
      window.history.replaceState({}, '', url);
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    volverA('/?servicio=sensores-de-fondo');
    volverA('/?servicio=sensores-de-fondo&interes=sensores-de-fondo#contacto');
    expect(screen.getByLabelText('Nombre').value).toBe('Ana Pérez');
    expect(screen.getByLabelText('Correo').value).toBe('ana@example.com');
  });

  it('preselecciona el servicio al consultar desde su ficha', () => {
    pintar();
    elegirServicio(SERVICIOS[1]);
    fireEvent.click(screen.getByRole('link', { name: 'Ver ficha técnica', exact: true }));
    expect(window.location.hash).toBe('');
    fireEvent.click(screen.getByRole('link', { name: 'Contactar por este servicio', exact: true }));
    expect(new URLSearchParams(window.location.search).get('interes')).toBe(SERVICIOS[1].slug);
    expect(screen.getByLabelText('Servicio de interés').value).toBe(SERVICIOS[1].titulo);
  });
});

describe('plantilla gsp: correcciones de auditoria', () => {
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
    fireEvent.click(elegirServicio(SERVICIOS[1]));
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
  const capaIntro = () => document.querySelector('.gsp-intro');
  const compuerta = () => document.querySelector('.gsp-compuerta');
  const abrir = () => fireEvent.click(screen.getByRole('button', { name: 'Abrir compuertas' }));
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
    expect(document.querySelector('.gsp-header').hasAttribute('inert')).toBe(false);
    expect(screen.getByRole('link', { name: /GSP Tecnole, inicio/i })).toBeTruthy();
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

  it('el clic inicia el video con sonido y la pista mecánica, con fuente y póster de escritorio', () => {
    pintar();
    const v = video();
    expect(v).toBeTruthy();
    expect(v.hasAttribute('autoplay')).toBe(false);
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    abrir();
    expect(v.muted).toBe(false);
    expect(HTMLMediaElement.prototype.play.mock.contexts).toEqual([v, capaIntro().querySelector('audio')]);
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

  it('muestra el texto a los 7,25 s del video sin liberar la intro ni reiniciar la entrada al terminar', () => {
    pintar();
    abrir();
    const titulo = screen.getByRole('heading', { level: 1 });
    const cuadro = imagenFinal();
    const medio = video();
    enSegundo(7.249);
    expect(hero().classList.contains('gsp-hero--texto-visible')).toBe(false);
    enSegundo(7.25);
    expect(hero().classList.contains('gsp-hero--texto-visible')).toBe(true);
    expect(hero().classList.contains('gsp-hero--intro')).toBe(true);
    expect(video()).toBe(medio);
    expect(document.querySelector('.gsp-header').hasAttribute('inert')).toBe(true);
    expect(document.querySelector('.gsp-hero__acciones').hasAttribute('inert')).toBe(true);
    expect(saltar()).toBeTruthy();
    fireEvent.ended(medio);
    esFinal();
    expect(hero().classList.contains('gsp-hero--texto-visible')).toBe(true);
    expect(screen.getByRole('heading', { level: 1 })).toBe(titulo);
    expect(imagenFinal()).toBe(cuadro);
  });

  it('permite saltar mientras el texto ya aparece sobre el video y detiene ambos audios', () => {
    pintar();
    abrir();
    const medio = video();
    const mecanica = capaIntro().querySelector('audio');
    enSegundo(7.25);
    fireEvent.click(saltar());
    esFinal();
    expect(hero().classList.contains('gsp-hero--texto-visible')).toBe(true);
    expect(HTMLMediaElement.prototype.pause.mock.contexts).toEqual(expect.arrayContaining([medio, mecanica]));
  });

  it('en telefono el video y el poster son los verticales', () => {
    window.matchMedia = mm(false, true);
    pintar();
    expect(video().getAttribute('src')).toBe(VIDEO_HERO.srcMovil);
    expect(video().getAttribute('poster')).toBe(VIDEO_HERO.posterMovil);
  });

  it('cruzar el breakpoint no cambia la fuente ni el cuadro de una intro en curso', () => {
    pintar();
    abrir();
    const original = video();
    window.matchMedia = mm(false, true);
    enSegundo(5);
    expect(video()).toBe(original);
    expect(video().getAttribute('src')).toBe(VIDEO_HERO.src);
    expect(video().getAttribute('poster')).toBe(VIDEO_HERO.poster);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(2);
    fireEvent.ended(video());
    esFinal();
    expect(imagenFinal().getAttribute('src')).toBe(VIDEO_HERO.final);
  });

  it('abre la compuerta desde el clic aunque el video tarde en reproducir y revela la portada al finalizar', () => {
    pintar();
    const medio = video();
    const pausar = vi.spyOn(medio, 'pause').mockImplementation(() => {});
    expect(compuerta().querySelector('img').getAttribute('src')).toBe(document.querySelector('.gsp-header .gsp-logo img').getAttribute('src'));
    expect(compuerta().classList.contains('gsp-compuerta--abierta')).toBe(false);
    abrir();
    expect(compuerta().classList.contains('gsp-compuerta--abierta')).toBe(true);
    expect(compuerta().classList.contains('gsp-compuerta--activada')).toBe(true);
    fireEvent.playing(medio);
    fireEvent.ended(medio);
    expect(pausar.mock.contexts.filter((medioPausado) => medioPausado === medio)).toHaveLength(1);
    expect(compuerta()).toBeNull();
    esFinal();
  });

  it('retira el video al terminar sin esperar un temporizador ni animationend y conserva el cuadro y el texto', () => {
    vi.useFakeTimers();
    pintar();
    abrir();
    const cuadro = imagenFinal();
    const titulo = screen.getByRole('heading', { level: 1 });
    const escenario = cuadro.closest('.gsp-hero__escenario');
    expect(video().closest('.gsp-hero__escenario')).toBe(escenario);
    expect(video().className).toBe(cuadro.className);
    fireEvent.playing(video());
    const programar = vi.spyOn(globalThis, 'setTimeout');
    fireEvent.ended(video());
    expect(programar.mock.calls.filter(([, espera]) => espera > 0)).toHaveLength(0);
    esFinal();
    expect(capaIntro()).toBeNull();
    expect(imagenFinal()).toBe(cuadro);
    expect(cuadro.closest('.gsp-hero__escenario')).toBe(escenario);
    expect(cuadro.getAttribute('src')).toBe(VIDEO_HERO.final);
    expect(screen.getByRole('heading', { level: 1 })).toBe(titulo);
  });

  it('espera hasta cinco segundos si el video nunca arranca', () => {
    vi.useFakeTimers();
    pintar();
    abrir();
    act(() => vi.advanceTimersByTime(4999));
    expect(video()).toBeTruthy();
    act(() => vi.advanceTimersByTime(1));
    esFinal();
  });

  it('si reproduce y se congela, sale a los 16 s desde el clic y recupera el foco', () => {
    vi.useFakeTimers();
    pintar();
    const titulo = screen.getByRole('heading', { level: 1 });
    const foco = vi.spyOn(titulo, 'focus');
    abrir();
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

  it.each(['saltar', 'error', 'desmontar'])('detiene el video y el audio mecánico al %s durante la apertura', (salida) => {
    const { unmount } = pintar();
    const v = video();
    const audio = capaIntro().querySelector('audio');
    abrir();
    if (salida === 'saltar') fireEvent.click(saltar());
    else if (salida === 'error') fireEvent.error(v);
    else unmount();
    expect(HTMLMediaElement.prototype.pause.mock.contexts).toEqual(expect.arrayContaining([v, audio]));
  });

  it('limpia los temporizadores al desmontar una intro en curso', () => {
    vi.useFakeTimers();
    const programar = vi.spyOn(globalThis, 'setTimeout');
    const cancelar = vi.spyOn(globalThis, 'clearTimeout');
    const { unmount } = pintar();
    abrir();
    const timer = (ms) => programar.mock.results[programar.mock.calls.findIndex(([, espera]) => espera === ms)].value;
    unmount();
    expect(hero()).toBeNull();
    expect(cancelar).toHaveBeenCalledWith(timer(5000));
    expect(cancelar).toHaveBeenCalledWith(timer(16000));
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
    pintar();
    await act(async () => { abrir(); });
    esFinal();
  });

  it('si el video falla queda el estado final', () => {
    pintar();
    act(() => { fireEvent.error(video()); });
    esFinal();
  });

  it('solo permite saltar durante el clip y habilita la topbar y la navegación al terminar', () => {
    pintar();
    const disponibles = () => [...document.querySelectorAll(
      '.plantilla-gsp :is(a[href], button, input, select, textarea, summary, [tabindex])',
    )].filter((elemento) => !elemento.closest('[inert], [hidden]'));
    expect(disponibles()).toEqual([saltar(), screen.getByRole('button', { name: 'Abrir compuertas' })]);
    abrir();
    fireEvent.ended(video());
    esFinal();
    const musica = screen.getByRole('button', { name: 'Música' });
    const estado = musica.getAttribute('aria-pressed');
    fireEvent.click(musica);
    expect(musica.getAttribute('aria-pressed')).not.toBe(estado);
    expect(disponibles()).toContain(screen.getByRole('link', { name: 'Ver servicios' }));
    expect(disponibles()).toContain(screen.getByRole('link', { name: 'Saltar al contenido' }));
  });

  it('la pausa en la topbar persiste y evita reproducir la intro en otra sesión', () => {
    pintar();
    fireEvent.click(saltar());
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

  it('la foto del equipo aparece debajo del hero y tiene texto alternativo', () => {
    pintar();
    const franja = document.querySelector('.gsp-equipo__foto');
    expect(franja.getAttribute('alt')).toMatch(/Personal de GSP Tecnole/);
    expect(hero().contains(franja)).toBe(false);
  });
});

describe('plantilla gsp: head de la pestania', () => {
  const meta = (nombre) => document.head.querySelector(`meta[name="${nombre}"]`)?.getAttribute('content');
  const link = (rel) => document.head.querySelector(`link[rel="${rel}"]`)?.getAttribute('href');
  const base = 'GSP Tecnole — Más de 20 años en levantamiento artificial y producción de pozos';

  beforeEach(() => {
    document.head.innerHTML = '<meta name="description" content="Pedidos online y gestion para tu negocio."><link rel="icon" href="/previo.svg">';
    document.title = base;
  });

  it('pone la descripcion y el icono de GSP al montar, y los devuelve al desmontar', () => {
    const { unmount } = pintar();
    expect(meta('description')).toBe(EMPRESA.bajada);
    expect(link('icon')).toBe('/brand/gsp/icono.svg');
    expect(link('apple-touch-icon')).toBe('/brand/gsp/icono-512.png');
    expect(link('manifest')).toBe('/api/manifest?slug=gsptecnole');
    unmount();
    expect(meta('description')).toBe('Pedidos online y gestion para tu negocio.');
    expect(link('icon')).toBe('/previo.svg');
    expect(document.head.querySelector('link[rel="apple-touch-icon"]')).toBeNull();
  });

  it('no cambia el titulo, tampoco al entrar al detalle y volver', () => {
    pintar({ biz_name: 'GSP Tecnole', slogan: 'Otro lema que no debe pisar el titulo' });
    expect(document.title).toBe(base);
    fireEvent.click(elegirServicio(SERVICIOS[1]));
    expect(document.title).toBe(`${SERVICIOS[1].titulo} — GSP Tecnole`);
    fireEvent.click(screen.getByRole('link', { name: 'Volver a todos los servicios' }));
    expect(document.title).toBe(base);
  });

  it('entrando por ?servicio= el titulo del detalle se mantiene y al desmontar vuelve el base', () => {
    window.history.replaceState({}, '', `/?servicio=${SERVICIOS[0].slug}`);
    const { unmount } = pintar();
    expect(document.title).toBe(`${SERVICIOS[0].titulo} — GSP Tecnole`);
    unmount();
    expect(document.title).toBe(base);
  });

  it('no cambia el tema del catalogo que ya tenia el body', () => {
    document.body.setAttribute('data-cp-theme', 'carbon');
    const { unmount } = pintar();
    expect(document.body.getAttribute('data-cp-theme')).toBe('carbon');
    unmount();
    expect(document.body.getAttribute('data-cp-theme')).toBe('carbon');
    document.body.removeAttribute('data-cp-theme');
  });
});
