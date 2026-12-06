import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter as _MemoryRouter } from 'react-router-dom';
import _Catalog from '../pages/Catalog';
import { _resetTenantCache } from '../lib/activeTenant';
import { tenantDeVistaPrevia } from '../lib/vistaPrevia';

const { fetchCatalog, fetchMpStatusPublic, cargarCiudadanos } = vi.hoisted(() => ({
  fetchCatalog: vi.fn(),
  fetchMpStatusPublic: vi.fn(),
  cargarCiudadanos: vi.fn(),
}));

vi.mock('../lib/supabase', () => ({ supabase: {} }));
vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({ addresses: [], isFavorite: () => false }),
}));
vi.mock('../lib/catalogService', () => ({ fetchCatalog }));
vi.mock('../services/paymentIntegrations', () => ({ fetchMpStatusPublic }));
vi.mock('../catalog-pro/plantillas/ciudadanos/PlantillaCiudadanos', () => {
  cargarCiudadanos();
  return { default: () => <h1>Portada institucional</h1> };
});

function pintarCatalogo() {
  return render(<_MemoryRouter><_Catalog /></_MemoryRouter>);
}

beforeEach(() => {
  _resetTenantCache();
  window.sessionStorage.clear();
  window.localStorage.clear();
  fetchCatalog.mockReset().mockImplementation(() => new Promise(() => {}));
  fetchMpStatusPublic.mockReset().mockResolvedValue(null);
});

afterEach(() => {
  cleanup();
  window.history.replaceState({}, '', '/');
  vi.unstubAllGlobals();
});

describe('portada pública de Ciudadanos del Mundo', () => {
  it('mantiene el catálogo normal en otro tenant aunque el parámetro apunte a la fundación', async () => {
    const loc = { hostname: 'cochi.divianco.app', search: '?tenant=ciudadanosdelmundo' };
    window.localStorage.setItem('cp_sett_cache', JSON.stringify({ catalog_music: false }));
    vi.stubGlobal('location', loc);
    expect(tenantDeVistaPrevia(loc)).toBeNull();
    pintarCatalogo();
    await waitFor(() => expect(fetchCatalog).toHaveBeenCalledOnce());
    expect(cargarCiudadanos).not.toHaveBeenCalled();
  });

  it('abre la portada por hostname sin montar el catálogo de tienda', async () => {
    vi.stubGlobal('location', { hostname: 'ciudadanosdelmundo.divianco.app' });
    pintarCatalogo();
    expect(await screen.findByRole('heading', { name: 'Portada institucional' })).toBeVisible();
    expect(fetchCatalog).not.toHaveBeenCalled();
    expect(fetchMpStatusPublic).not.toHaveBeenCalled();
  });

  it('funciona en la vista previa local sin consultar el catálogo de tienda', async () => {
    window.history.replaceState({}, '', '/?tenant=ciudadanosdelmundo');
    pintarCatalogo();
    expect(await screen.findByRole('heading', { name: 'Portada institucional' })).toBeVisible();
    expect(fetchCatalog).not.toHaveBeenCalled();
    expect(fetchMpStatusPublic).not.toHaveBeenCalled();
  });
});
