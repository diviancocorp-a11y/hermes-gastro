import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter as _MemoryRouter } from 'react-router-dom';
import _Catalog from '../pages/Catalog';
import { _resetTenantCache } from '../lib/activeTenant';
import { tenantDeVistaPrevia } from '../lib/vistaPrevia';

const { fetchCatalog, fetchMpStatusPublic, cargarCdm } = vi.hoisted(() => ({ fetchCatalog: vi.fn(), fetchMpStatusPublic: vi.fn(), cargarCdm: vi.fn() }));
vi.mock('../lib/supabase', () => ({ supabase: {} }));
vi.mock('../contexts/AuthContext', () => ({ useAuth: () => ({ addresses: [], isFavorite: () => false }) }));
vi.mock('../lib/catalogService', () => ({ fetchCatalog }));
vi.mock('../services/paymentIntegrations', () => ({ fetchMpStatusPublic }));
vi.mock('../catalog-pro/plantillas/cdm/PlantillaCdm', () => {
  cargarCdm();
  return { default: () => <h1>Portada del canal CDM</h1> };
});
vi.mock('../catalog-pro/plantillas/ciudadanos/PlantillaCiudadanos', () => ({ default: () => <h1>Portada de la fundación</h1> }));

const pintar = () => render(<_MemoryRouter><_Catalog /></_MemoryRouter>);
beforeEach(() => {
  _resetTenantCache();
  window.sessionStorage.clear(); window.localStorage.clear();
  fetchCatalog.mockReset().mockImplementation(() => new Promise(() => {}));
  fetchMpStatusPublic.mockReset().mockResolvedValue(null);
});
afterEach(() => { cleanup(); window.history.replaceState({}, '', '/'); vi.unstubAllGlobals(); });

describe('aislamiento de la portada de CDM', () => {
  it('no acepta cambiar a CDM con query en el hostname de otro negocio', async () => {
    const loc = { hostname: 'cochi.divianco.app', search: '?tenant=cdm' };
    window.localStorage.setItem('cp_sett_cache', JSON.stringify({ catalog_music: false }));
    vi.stubGlobal('location', loc);
    expect(tenantDeVistaPrevia(loc)).toBeNull();
    pintar();
    await waitFor(() => expect(fetchCatalog).toHaveBeenCalledOnce());
    expect(cargarCdm).not.toHaveBeenCalled();
  });
  it('abre CDM por hostname sin montar el checkout del catalogo', async () => {
    vi.stubGlobal('location', { hostname: 'cdm.divianco.app' });
    pintar();
    expect(await screen.findByRole('heading', { name: 'Portada del canal CDM' })).toBeVisible();
    expect(fetchCatalog).not.toHaveBeenCalled();
    expect(fetchMpStatusPublic).not.toHaveBeenCalled();
  });
  it('conserva la portada de la fundacion en su propio slug', async () => {
    vi.stubGlobal('location', { hostname: 'ciudadanosdelmundo.divianco.app' });
    pintar();
    expect(await screen.findByRole('heading', { name: 'Portada de la fundación' })).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Portada del canal CDM' })).not.toBeInTheDocument();
  });
  it('permite revisar CDM con el mecanismo existente de preview', async () => {
    window.history.replaceState({}, '', '/?tenant=cdm');
    pintar();
    expect(await screen.findByRole('heading', { name: 'Portada del canal CDM' })).toBeVisible();
    expect(fetchCatalog).not.toHaveBeenCalled();
  });
});
