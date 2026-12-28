import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import _PlantillaCdm from '../catalog-pro/plantillas/cdm/PlantillaCdm';
import { contactosCdm, enlaceCorreo, enlaceSocial } from '../catalog-pro/plantillas/cdm/contactos';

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
    expect(screen.getByRole('link', { name: /Escríbenos en Instagram/ })).toHaveAttribute('href', 'https://www.instagram.com/somoscdmtv');
    expect(screen.getByText(/Más formas de encontrarnos, próximamente/)).toBeInTheDocument();
    expect(container.querySelectorAll('.cdm-streaming__burbuja--pendiente')).toHaveLength(4);
    expect(container.querySelectorAll('.cdm-streaming__burbuja[href]')).toHaveLength(1);
    expect([...container.querySelectorAll('a')].every((link) => /^(#|\/admin|https:\/\/dico\.grupodivianco\.com$|https:\/\/www.instagram.com\/somoscdmtv$)/.test(link.getAttribute('href')))).toBe(true);
    expect(screen.queryByText(/WhatsApp|Música|Pausar animaciones/)).not.toBeInTheDocument();
    const estudio = container.querySelector('.cdm-streaming__monitor-pantalla img');
    expect(estudio).toHaveAttribute('width', '1672');
    expect(estudio).toHaveAttribute('height', '941');
    expect(container.querySelector('.cdm-streaming__monitor-soporte')).toBeInTheDocument();
  });

  it('cambia el interes sin fingir el envio de un formulario', () => {
    render(<_PlantillaCdm />);
    fireEvent.click(screen.getByRole('radio', { name: 'Mi marca' }));
    expect(screen.getByRole('radio', { name: 'Mi marca' })).toBeChecked();
    expect(screen.getByText(/espacios para marcas que quieran acompañar/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /enviar/i })).not.toBeInTheDocument();
  });

  it('publica solo redes configuradas y excluye WhatsApp aunque este cargado', async () => {
    fetchCatalog.mockResolvedValue({ settings: { instagram: '@cdm.isla', facebook: 'https://www.facebook.com/cdm.isla', youtube: 'https://www.youtube.com/@cdmisla', tiktok: '@cdmisla', whatsapp: '+58 414 123 4567' } });
    render(<_PlantillaCdm />);
    expect(await screen.findByRole('link', { name: 'Instagram' })).toHaveAttribute('href', 'https://www.instagram.com/somoscdmtv');
    expect(screen.getByRole('link', { name: 'Facebook' })).toHaveAttribute('href', 'https://www.facebook.com/cdm.isla');
    expect(screen.getByRole('link', { name: 'YouTube' })).toHaveAttribute('href', 'https://www.youtube.com/@cdmisla');
    expect(screen.getByRole('link', { name: 'TikTok' })).toHaveAttribute('href', 'https://www.tiktok.com/@cdmisla');
    expect(document.querySelector('a[href*="wa.me"]')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Correo, próximamente')).not.toHaveAttribute('href');
    expect(screen.getByLabelText('Correo, próximamente')).not.toHaveAttribute('tabindex');
  });

  it('mantiene Instagram aunque la base no responda', async () => {
    fetchCatalog.mockRejectedValue(new Error('402'));
    render(<_PlantillaCdm />);
    await waitFor(() => expect(fetchCatalog).toHaveBeenCalledOnce());
    expect(screen.getByRole('link', { name: 'Instagram' })).toHaveAttribute('href', 'https://www.instagram.com/somoscdmtv');
  });

  it('rechaza protocolos, dominios y correos no seguros', () => {
    for (const entrada of ['javascript:alert(1)', 'http://instagram.com/cdm', 'https://instagram.com.evil.test/cdm', 'https://evil.test/cdm', 'https://user:pass@instagram.com/cdm']) {
      expect(enlaceSocial('instagram', entrada)).toBeNull();
    }
    expect(enlaceSocial('tiktok', '@cdm.isla')).toBe('https://www.tiktok.com/@cdm.isla');
    expect(enlaceCorreo('hola@cdm.test', 'Quiero participar')).toBe('mailto:hola@cdm.test?subject=Quiero%20participar');
    expect(enlaceCorreo('hola@cdm.test%0aBcc:otro@test.com')).toBeNull();
    expect(contactosCdm({}, 'hola@cdm.test').map((canal) => canal.id)).toEqual(['correo', 'instagram', 'facebook', 'youtube', 'tiktok']);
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
