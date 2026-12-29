import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import _PlantillaCdm from '../catalog-pro/plantillas/cdm/PlantillaCdm';
import { horaLegible, momentoCdm } from '../catalog-pro/plantillas/cdm/horaCdm';

// Caracas es UTC-4 todo el año.
const enCaracas = (hora) => new Date(`2026-12-29T${hora}:00-04:00`);
const INSTAGRAM = 'https://www.instagram.com/somoscdmtv/';

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(enCaracas('20:30')); });
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('landing independiente de CDM', () => {
  it('presenta el canal en preparacion, sin fingir una emision', () => {
    const { container } = render(<_PlantillaCdm />);
    expect(container.firstChild).toHaveClass('cp-root', 'cdm-streaming');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('La isla tiene tema');
    expect(screen.getByText(/Estamos preparando CDM/)).toBeInTheDocument();
    expect(screen.getByText(/La fecha está por anunciar/)).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/En vivo|Repetición|Ejemplo|Faltan/);
    expect(screen.getByText(/Las personas no son reales/)).toBeInTheDocument();
    expect(screen.getByText(/Imagen de idea del estudio/)).toBeInTheDocument();
  });

  it('solo enlaza a lo que existe', () => {
    const { container } = render(<_PlantillaCdm />);
    expect(screen.getByRole('link', { name: 'Escríbenos a @somoscdmtv' })).toHaveAttribute('href', INSTAGRAM);
    for (const enlace of container.querySelectorAll('a')) {
      const href = enlace.getAttribute('href');
      if (href.startsWith('#')) expect(container.querySelector(href)).toBeInTheDocument();
      else expect([INSTAGRAM, 'https://dico.grupodivianco.com']).toContain(href);
    }
    expect(container.querySelectorAll('[data-dico-tenant-banner]')).toHaveLength(1);
  });

  it('abre la ventana segun la hora de Margarita', () => {
    const casos = [['05:59', 'noche'], ['06:00', 'dia'], ['16:59', 'dia'], ['17:00', 'tarde'], ['19:00', 'noche'], ['00:05', 'noche']];
    for (const [hora, luz] of casos) expect(momentoCdm(enCaracas(hora)).luz, hora).toBe(luz);
    expect(momentoCdm(enCaracas('00:05')).hora).toBe(0);
    expect(horaLegible(enCaracas('20:30'), 'America/Caracas').replace(/\u00a0/g, ' ')).toBe('8:30 p. m.');
    expect(horaLegible(enCaracas('00:05'), 'America/Caracas').replace(/\u00a0/g, ' ')).toBe('12:05 a. m.');
  });

  it('pasa de tarde a noche sin recargar', () => {
    vi.setSystemTime(enCaracas('18:59'));
    render(<_PlantillaCdm />);
    expect(screen.getByAltText(/atardecer/)).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(60000); });
    expect(screen.getByAltText(/de noche/)).toBeInTheDocument();
  });

  it('marca la hora actual dentro de la jornada y ninguna fuera de ella', () => {
    vi.setSystemTime(enCaracas('11:15'));
    const { unmount } = render(<_PlantillaCdm />);
    expect(screen.getAllByRole('listitem')).toHaveLength(12);
    expect(screen.getByText('Ahora').parentElement).toHaveTextContent(/^11 a\.\sm\./);
    expect(screen.getByText('Ahora').parentElement).toHaveAttribute('aria-current', 'time');
    unmount();
    vi.setSystemTime(enCaracas('20:30'));
    render(<_PlantillaCdm />);
    expect(screen.queryByText('Ahora')).not.toBeInTheDocument();
  });

  it('abre un enlace directo a una seccion', () => {
    const bajar = vi.fn();
    Element.prototype.scrollIntoView = bajar;
    window.location.hash = '#cdm-participa';
    render(<_PlantillaCdm />);
    expect(bajar.mock.contexts[0]).toBe(document.getElementById('cdm-participa'));
    window.location.hash = '';
    delete Element.prototype.scrollIntoView;
  });

  it('cambia el interes sin fingir el envio de un formulario', () => {
    render(<_PlantillaCdm />);
    fireEvent.click(screen.getByRole('radio', { name: 'Mi marca' }));
    expect(screen.getByRole('radio', { name: 'Mi marca' })).toBeChecked();
    expect(screen.getByRole('status')).toHaveTextContent(/Tu negocio puede ser parte/);
    expect(screen.queryByRole('button', { name: /enviar/i })).not.toBeInTheDocument();
  });

  it('restaura titulo, favicon y tema al desmontar', () => {
    document.title = 'Página anterior';
    document.body.setAttribute('data-cp-theme', 'ambar');
    const icono = document.createElement('link');
    icono.rel = 'icon'; icono.href = '/anterior.svg';
    document.head.appendChild(icono);
    const { unmount } = render(<_PlantillaCdm />);
    expect(document.title).toBe('CDM TV — La isla tiene tema');
    expect(document.head.querySelector('link[rel="icon"]').getAttribute('href')).toBe('/brand/cdm/avatar.svg');
    unmount();
    expect(document.title).toBe('Página anterior');
    expect(document.head.querySelector('link[rel="icon"]').getAttribute('href')).toBe('/anterior.svg');
    expect(document.body).toHaveAttribute('data-cp-theme', 'ambar');
    document.head.querySelectorAll('link[rel="icon"]').forEach((node) => node.remove());
  });
});
