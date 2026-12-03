import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import PlantillaGsp from '../catalog-pro/plantillas/gsp/PlantillaGsp';
import { CONTACTO, EMPRESA, SERVICIOS } from '../catalog-pro/plantillas/gsp/contenido';

const pintar = (settings = { whatsapp: '+58 412 555 01 02' }) => render(<PlantillaGsp settings={settings} />);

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

  it('lista los 5 servicios con enlace real ?servicio=<slug>', () => {
    pintar();
    const seccion = document.getElementById('servicios');
    for (const s of SERVICIOS) {
      const a = within(seccion).getByRole('link', { name: s.titulo });
      expect(a.getAttribute('href')).toBe(`/?servicio=${s.slug}`);
    }
    expect(SERVICIOS).toHaveLength(5);
  });

  it('el grafico tiene su tabla equivalente', () => {
    pintar();
    const tabla = document.querySelector('.gsp-detalles table');
    expect(tabla).toBeTruthy();
    expect(tabla.querySelectorAll('tbody tr')).toHaveLength(8);
    for (const svg of document.querySelectorAll('svg.gsp-grafico__svg')) expect(svg.querySelector('desc').textContent).toMatch(/mes 3/);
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
