import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter as _MemoryRouter } from 'react-router-dom';
import _NotFound from '../pages/NotFound';
// Precarga el chunk diferido: en frio puede tardar mas que el segundo de findBy.
import '../catalog-pro/plantillas/cdm/NoEncontradaCdm';

vi.mock('../lib/supabase', () => ({ supabase: {} }));
const pintar = (hostname) => {
  vi.stubGlobal('location', { hostname });
  return render(<_MemoryRouter><_NotFound /></_MemoryRouter>);
};
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('404 por sitio', () => {
  it('CDM muestra la suya, sin comida ni catalogo', async () => {
    const { container } = pintar('cdm.divianco.app');
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Aquí nohay señal.');
    expect(screen.getByRole('link', { name: /Volver a la portada/ })).toHaveAttribute('href', '/');
    expect(container.textContent).not.toMatch(/comida|catálogo|buscás/);
    expect(document.title).toContain('CDM');
  });
  it('el resto de negocios conserva la general', () => {
    pintar('cochi.divianco.app');
    expect(screen.getByText('Parece que te perdiste')).toBeInTheDocument();
  });

  // public/404.html atiende las direcciones que no existen, sin cargar la app.
  it.each([['cdm.divianco.app', 'cdm', /CDM/], ['cochi.divianco.app', '', /^404/]])('la 404 estatica de %s', (hostname, clase, titulo) => {
    const html = readFileSync('public/404.html', 'utf8');
    const doc = new DOMParser().parseFromString(html, 'text/html');
    class Imagen {}
    new Function('location', 'document', 'Image', doc.querySelector('script').textContent)({ hostname }, doc, Imagen);
    expect(doc.documentElement.className).toBe(clase);
    expect(doc.title).toMatch(titulo);
    expect(doc.querySelector('.cdm-404 h1').textContent).toBe('Aquí nohay señal.');
  });
});
