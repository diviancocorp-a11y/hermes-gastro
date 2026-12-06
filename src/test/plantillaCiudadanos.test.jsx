import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import _PlantillaCiudadanos from '../catalog-pro/plantillas/ciudadanos/PlantillaCiudadanos';

vi.mock('../lib/tenantHead', () => ({ applyTenantHead: vi.fn() }));

beforeEach(() => {
  window.matchMedia = vi.fn(() => ({ matches: false }));
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('landing Ciudadanos del Mundo', () => {
  it('presenta la fundacion con un unico h1 y distingue proyectos de ideas', () => {
    const { container } = render(<_PlantillaCiudadanos />);
    expect(container.firstChild).toHaveClass('cp-root', 'plantilla-ciudadanos');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Un mundo que se encuentra');
    expect(screen.getByText(/Proyecto en desarrollo/)).toBeInTheDocument();
    expect(screen.getByText(/Propuestas en etapa de idea/)).toBeInTheDocument();
    expect(screen.getByText(/no tienen fechas de apertura/)).toBeInTheDocument();
    expect(screen.queryByText(/22944|032764|Cultural Ciudadanos/)).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /donar/i })).not.toBeInTheDocument();
  });

  it('abre la carta completa despues de la obra y devuelve el foco al cerrarla', () => {
    render(<_PlantillaCiudadanos />);
    const abrir = screen.getByRole('button', { name: 'Leer la intención artística' });
    const carta = document.querySelector('.cdm-carta');
    // jsdom no implementa los metodos del dialog nativo.
    carta.showModal = vi.fn(() => carta.setAttribute('open', ''));
    carta.close = vi.fn(() => {
      carta.removeAttribute('open');
      fireEvent(carta, new Event('close'));
    });
    abrir.focus();
    fireEvent.click(abrir);
    expect(carta.showModal).toHaveBeenCalledOnce();
    expect(screen.getByRole('dialog', { name: 'Libertad y Paz' })).toBeVisible();
    expect(carta.querySelectorAll('.cdm-carta__texto p')).toHaveLength(6);
    expect(within(carta).getByText(/Hay momentos en la vida de una creadora/)).toBeInTheDocument();
    expect(within(carta).queryByText(/Maduro/)).not.toBeInTheDocument();
    fireEvent(carta, new Event('cancel', { cancelable: true }));
    expect(carta.close).toHaveBeenCalledOnce();
    expect(carta).not.toHaveAttribute('open');
    expect(abrir).toHaveFocus();
    expect(screen.queryByRole('button', { name: /Vista frontal|Vista nocturna|Vista posterior/ })).not.toBeInTheDocument();
    const nota = document.querySelector('.cdm-proyecto__nota');
    const foto = document.querySelector('.cdm-proceso');
    expect(document.querySelector('.cdm-proyecto__estudio').compareDocumentPosition(nota)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(nota.compareDocumentPosition(foto)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(foto.compareDocumentPosition(document.querySelector('.cdm-simbolos'))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('prepara un correo real con el interes elegido sin fingir un envio', () => {
    render(<_PlantillaCiudadanos />);
    fireEvent.change(screen.getByLabelText('¿Cómo te gustaría participar?'), { target: { value: 'alianzas' } });
    const link = screen.getByRole('link', { name: /Escribir a la fundación/ });
    expect(link.getAttribute('href')).toMatch(/^mailto:f\.ciudadmundo@gmail\.com\?/);
    expect(decodeURIComponent(link.getAttribute('href'))).toContain('Propuesta de alianza');
    expect(screen.queryByText(/mensaje enviado/i)).not.toBeInTheDocument();
  });

  it('cierra el menu con Escape y devuelve el foco al control', () => {
    render(<_PlantillaCiudadanos />);
    const boton = screen.getByRole('button', { name: 'Menú' });
    fireEvent.click(boton);
    expect(boton).toHaveAttribute('aria-expanded', 'true');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(boton).toHaveAttribute('aria-expanded', 'false');
    expect(boton).toHaveFocus();
  });

  it('expone contactos y creditos sin inventar redes o sedes', () => {
    render(<_PlantillaCiudadanos />);
    const archivo = within(document.getElementById('nosotros'));
    expect(archivo.getByRole('heading', { name: 'Un encuentro con Rumania' })).toBeInTheDocument();
    expect(archivo.getByRole('link', { name: /Abrir el recorte completo/ })).toHaveAttribute('target', '_blank');
    const contacto = within(document.getElementById('contacto'));
    expect(contacto.getByRole('link', { name: 'f.ciudadmundo@gmail.com' })).toHaveAttribute('href', 'mailto:f.ciudadmundo@gmail.com');
    expect(contacto.getByRole('link', { name: /Conversar por WhatsApp/ })).toHaveAttribute('href', 'https://wa.me/584143001727');
    expect(screen.getByText(/RIF J-31038798-2/)).toBeInTheDocument();
    expect(screen.getByText(/Paisajes de contexto; no representan actividades/)).toBeInTheDocument();
  });
});
