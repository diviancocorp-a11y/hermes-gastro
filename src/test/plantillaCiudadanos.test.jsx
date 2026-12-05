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

  it('permite elegir la vista principal y conserva la descripcion de render', () => {
    render(<_PlantillaCiudadanos />);
    const frontal = screen.getByRole('button', { name: 'Vista frontal' });
    expect(screen.getByRole('button', { name: 'Vista nocturna' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(frontal);
    expect(frontal).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Vista nocturna' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText('Vista principal: vista frontal.')).toBeInTheDocument();
    expect(screen.getByText(/No es una fotografía de una obra instalada/)).toBeInTheDocument();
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
    const contacto = within(document.getElementById('contacto'));
    expect(contacto.getByRole('link', { name: 'f.ciudadmundo@gmail.com' })).toHaveAttribute('href', 'mailto:f.ciudadmundo@gmail.com');
    expect(contacto.getByRole('link', { name: /Conversar por WhatsApp/ })).toHaveAttribute('href', 'https://wa.me/584143001727');
    expect(screen.getByText(/RIF J-31038798-2/)).toBeInTheDocument();
    expect(screen.getByText(/Paisajes de contexto; no representan actividades/)).toBeInTheDocument();
  });
});
