import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import _PlantillaCdm from '../catalog-pro/plantillas/cdm/PlantillaCdm';

const { fetchCatalog } = vi.hoisted(() => ({ fetchCatalog: vi.fn() }));
vi.mock('../services/catalog', () => ({ fetchCatalog }));

beforeEach(() => {
  fetchCatalog.mockReset().mockResolvedValue({ settings: {} });
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('landing independiente de CDM', () => {
  it('presenta un proyecto en preparacion y rotula las cuatro aplicaciones conceptuales', async () => {
    const { container } = render(<_PlantillaCdm />);
    expect(container.firstChild).toHaveClass('cp-root', 'cdm-streaming');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('La islatiene tema.');
    expect(screen.getByText(/Estamos preparando CDM/)).toBeInTheDocument();
    expect(container.querySelectorAll('figure')).toHaveLength(4);
    expect([...container.querySelectorAll('figure')].every((node) => /conceptual/i.test(node.textContent))).toBe(true);
    expect(screen.getByText(/No corresponde a un episodio publicado/)).toBeInTheDocument();
    expect(screen.getByText(/Todavía no hay productos ni entradas a la venta/)).toBeInTheDocument();
    await waitFor(() => expect(fetchCatalog).toHaveBeenCalledOnce());
    expect(screen.queryByRole('link', { name: /Conversar con CDM/ })).not.toBeInTheDocument();
    expect(screen.getByText(/Estamos preparando los canales de contacto/)).toBeInTheDocument();
    expect([...container.querySelectorAll('a')].every((link) => /^(#|\/admin)/.test(link.getAttribute('href')))).toBe(true);
  });

  it('cambia el interes sin fingir el envio de un formulario', () => {
    render(<_PlantillaCdm />);
    fireEvent.click(screen.getByRole('radio', { name: 'Mi marca' }));
    expect(screen.getByRole('radio', { name: 'Mi marca' })).toBeChecked();
    expect(screen.getByText(/espacios para marcas que quieran acompañar/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /enviar/i })).not.toBeInTheDocument();
  });

  it('abre solo el contacto configurado y usa el interes elegido', async () => {
    fetchCatalog.mockResolvedValue({ settings: { whatsapp: '+58 414 123 4567' } });
    render(<_PlantillaCdm />);
    fireEvent.click(screen.getByRole('radio', { name: 'Encuentros' }));
    const enlace = await screen.findByRole('link', { name: /Conversar con CDM/ });
    expect(enlace.getAttribute('href')).toMatch(/^https:\/\/wa.me\/584141234567\?/);
    expect(decodeURIComponent(enlace.getAttribute('href'))).toContain('conocer los futuros encuentros');
  });

  it('restaura titulo, favicon y tema al desmontar', () => {
    document.title = 'Página anterior';
    document.body.setAttribute('data-cp-theme', 'ambar');
    const icono = document.createElement('link');
    icono.rel = 'icon'; icono.href = '/anterior.svg';
    document.head.appendChild(icono);
    const { unmount } = render(<_PlantillaCdm />);
    expect(document.title).toContain('CDM');
    expect(document.head.querySelector('link[rel="icon"]').getAttribute('href')).toBe('/brand/cdm/avatar.svg');
    unmount();
    expect(document.title).toBe('Página anterior');
    expect(document.head.querySelector('link[rel="icon"]').getAttribute('href')).toBe('/anterior.svg');
    expect(document.body).toHaveAttribute('data-cp-theme', 'ambar');
    document.head.querySelectorAll('link[rel="icon"]').forEach((node) => node.remove());
  });
});
