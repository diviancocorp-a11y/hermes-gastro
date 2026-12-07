import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import _GspPozo from '../catalog-pro/plantillas/gsp/GspPozo';
import _PlantillaGsp from '../catalog-pro/plantillas/gsp/PlantillaGsp';
import { SERVICIOS } from '../catalog-pro/plantillas/gsp/contenido';
import { CLAVE_INTRO_VISTA } from '../catalog-pro/plantillas/gsp/GspHeroPozo';

const observadores = [];
const redimensionadores = [];

class ObservadorInterseccion {
  constructor(alCruzar, opciones) {
    this.alCruzar = alCruzar;
    this.opciones = opciones;
    this.vistos = [];
    this.desconectado = false;
    observadores.push(this);
  }
  observe(el) { this.vistos.push(el); }
  disconnect() { this.desconectado = true; }
}

class ObservadorTamano {
  constructor(alMedir) { this.alMedir = alMedir; this.desconectado = false; redimensionadores.push(this); }
  observe() {}
  disconnect() { this.desconectado = true; }
}

// matchMedia con listeners, para probar el cambio en caliente de prefers-reduced-motion.
function simularMovimiento(inicial) {
  const estado = { matches: inicial, oyentes: new Set() };
  const mq = {
    get matches() { return estado.matches; },
    addEventListener: (_, f) => estado.oyentes.add(f),
    removeEventListener: (_, f) => estado.oyentes.delete(f),
  };
  vi.stubGlobal('matchMedia', () => mq);
  return {
    estado,
    cambiar(valor) {
      estado.matches = valor;
      act(() => { estado.oyentes.forEach((f) => f({ matches: valor })); });
    },
  };
}

// Raiz con las secciones reales (ids del DOM de la plantilla) y un pie, para que el pozo las observe.
function pintarEnRaiz(ui) {
  const raiz = document.createElement('div');
  raiz.className = 'plantilla-gsp';
  for (const id of ['equipo', 'servicios', 'fausto', 'contacto']) {
    const seccion = document.createElement('section');
    seccion.id = id;
    raiz.appendChild(seccion);
  }
  const pie = document.createElement('footer');
  pie.className = 'gsp-footer';
  raiz.appendChild(pie);
  document.body.appendChild(raiz);
  const montado = render(ui, { container: raiz.appendChild(document.createElement('div')) });
  return { ...montado, raiz };
}

const cruzar = (observador, id, cruza) => {
  act(() => { observador.alCruzar([{ target: { id }, isIntersecting: cruza }]); });
};

beforeEach(() => {
  observadores.length = 0;
  redimensionadores.length = 0;
  vi.stubGlobal('IntersectionObserver', ObservadorInterseccion);
  vi.stubGlobal('ResizeObserver', ObservadorTamano);
  window.history.replaceState({}, '', '/');
  window.scrollTo = vi.fn();
  window.sessionStorage.clear();
  window.sessionStorage.setItem(CLAVE_INTRO_VISTA, '1');
  window.localStorage.removeItem('dico-pop-quieto');
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('gsp pozo', () => {
  it('con enIntro no renderiza nada', () => {
    const { container } = pintarEnRaiz(<_GspPozo enIntro />);
    expect(container.innerHTML).toBe('');
    expect(document.querySelector('.gsp-regpozo')).toBeNull();
    expect(observadores).toHaveLength(0);
  });

  it('es decorativo: aria-hidden y nada enfocable', () => {
    pintarEnRaiz(<_GspPozo />);
    const pozo = document.querySelector('.gsp-regpozo');
    expect(pozo.getAttribute('aria-hidden')).toBe('true');
    expect(pozo.querySelectorAll('a, button, input, select, textarea, summary, [tabindex], [contenteditable]')).toHaveLength(0);
  });

  it('muestra la estacion de la seccion que cruza la linea del 45% y oculta la sonda sin ninguna', () => {
    pintarEnRaiz(<_GspPozo />);
    const [io] = observadores;
    expect(io.opciones.rootMargin).toBe('-45% 0px -55% 0px');
    expect(io.vistos.map((el) => el.id)).toEqual(['equipo', 'servicios', 'fausto', 'contacto']);
    const sonda = document.querySelector('.gsp-regpozo__sonda');
    const etiqueta = document.querySelector('.gsp-regpozo__etiqueta');
    expect(sonda.getAttribute('data-visible')).toBe('false');

    cruzar(io, 'servicios', true);
    expect(etiqueta.textContent).toBe('02 · SERVICIOS');
    expect(sonda.getAttribute('data-visible')).toBe('true');

    cruzar(io, 'servicios', false);
    expect(sonda.getAttribute('data-visible')).toBe('false');

    cruzar(io, 'contacto', true);
    expect(etiqueta.textContent).toBe('04 · CONTACTO');
    expect(sonda.getAttribute('data-visible')).toBe('true');
  });

  it('con quieto apaga el pulso y el fade', () => {
    pintarEnRaiz(<_GspPozo quieto />);
    expect(document.querySelector('.gsp-regpozo').getAttribute('data-quieto')).toBe('true');
  });

  it('con prefers-reduced-motion lo apaga, y sigue el cambio en caliente', () => {
    const movimiento = simularMovimiento(true);
    pintarEnRaiz(<_GspPozo />);
    const pozo = document.querySelector('.gsp-regpozo');
    expect(pozo.getAttribute('data-quieto')).toBe('true');
    movimiento.cambiar(false);
    expect(pozo.getAttribute('data-quieto')).toBe('false');
    movimiento.cambiar(true);
    expect(pozo.getAttribute('data-quieto')).toBe('true');
  });

  it('al desmontar desconecta los observers y saca los listeners', () => {
    const movimiento = simularMovimiento(false);
    const agregar = vi.spyOn(window, 'addEventListener');
    const sacar = vi.spyOn(window, 'removeEventListener');
    const { unmount } = pintarEnRaiz(<_GspPozo />);
    const alScroll = agregar.mock.calls.find(([tipo]) => tipo === 'scroll');
    expect(alScroll[2]).toEqual({ passive: true });
    expect(movimiento.estado.oyentes.size).toBe(1);
    unmount();
    expect(observadores.every((o) => o.desconectado)).toBe(true);
    expect(redimensionadores.every((o) => o.desconectado)).toBe(true);
    expect(sacar.mock.calls.some(([tipo, f]) => tipo === 'scroll' && f === alScroll[1])).toBe(true);
    expect(movimiento.estado.oyentes.size).toBe(0);
  });
});

describe('plantilla gsp: el pozo solo va en la portada', () => {
  beforeEach(() => { simularMovimiento(false); }); // GspFausto pide matchMedia al montar
  it('aparece en el inicio', () => {
    render(<_PlantillaGsp settings={{ whatsapp: '+58 412 555 01 02' }} />);
    expect(document.querySelector('.plantilla-gsp .gsp-regpozo')).not.toBeNull();
  });

  it('con ?servicio= no se renderiza', () => {
    window.history.replaceState({}, '', `/?servicio=${SERVICIOS[0].slug}`);
    render(<_PlantillaGsp settings={{ whatsapp: '+58 412 555 01 02' }} />);
    expect(document.querySelector('.gsp-regpozo')).toBeNull();
  });

  it('con la ficha de Fausto tampoco', () => {
    window.history.replaceState({}, '', '/?servicio=ficha-fausto');
    render(<_PlantillaGsp settings={{ whatsapp: '+58 412 555 01 02' }} />);
    expect(document.querySelector('.gsp-regpozo')).toBeNull();
  });
});
