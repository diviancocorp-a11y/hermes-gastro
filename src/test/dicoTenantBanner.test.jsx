import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter as _MemoryRouter, Route as _Route, Routes as _Routes } from 'react-router-dom';
import _CatalogFooter from '../catalog-pro/CatalogFooter';
import _PopFooter from '../catalog-pro/plantillas/PopFooter';
import _GspFooter from '../catalog-pro/plantillas/gsp/GspFooter';
import _PlantillaCdm from '../catalog-pro/plantillas/cdm/PlantillaCdm';
import _InfoPage from '../pages/InfoPage';
import { fetchPublicInfoPage } from '../services/infoPages';

vi.mock('../services/catalog', () => ({ fetchCatalog: vi.fn(() => Promise.resolve({ settings: {} })) }));
vi.mock('../lib/activeTenant', () => ({ getTenantSlugSync: () => 'demo' }));
vi.mock('../catalog-pro/useCatalogMusic', () => ({ default: () => [false, vi.fn()] }));
vi.mock('../services/infoPages', () => ({ fetchPublicInfoPage: vi.fn() }));
beforeEach(() => { vi.clearAllMocks(); history.replaceState(null, '', '/'); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

function comprobarBanner(container) {
  const banners = container.querySelectorAll('[data-dico-tenant-banner]');
  expect(banners).toHaveLength(1);
  expect(banners[0]).toHaveAttribute('href', 'https://dico.grupodivianco.com');
  expect(banners[0]).toHaveAttribute('target', '_blank');
  expect(banners[0]).toHaveAttribute('rel', 'noopener noreferrer');
  expect(banners[0].querySelector('img')).toHaveAttribute('src', '/brand/dico/dico-2d-neutral.png');
  expect(banners[0]).toHaveTextContent('¿Tenés un negocio? Dico para tu local');
  expect(banners[0]).toHaveTextContent('Catálogo, pedidos, stock, recetas y reportes. Tocá para conocer más.');
}

describe('banner Dico compartido', () => {
  it.each([
    ['catálogo por defecto', () => <_CatalogFooter settings={{ biz_name: 'Demo', country: 'VE' }} />],
    ['Pop y Cochi', () => <_PopFooter nombre="Demo" settings={{ country: 'VE' }} quieto onAlternar={vi.fn()} musica={false} />],
    ['GSP', () => <_GspFooter numero="584141234567" secciones={[]} enlaceNav={() => ({ href: '#inicio' })} />],
    ['CDM streaming independiente', () => <_PlantillaCdm />],
  ])('aparece una sola vez en %s', (_nombre, pintar) => {
    const { container } = render(pintar()); comprobarBanner(container);
  });
  it.each([0, 2])('aparece una vez en InfoPage con %s bloques footer_legal', async (cantidad) => {
    fetchPublicInfoPage.mockResolvedValue({ title: 'Información', blocks: Array.from({ length: cantidad }, () => ({ type: 'footer_legal', body: 'Información legal.' })) });
    const { container } = render(<_MemoryRouter initialEntries={['/info/prueba']}><_Routes><_Route path="/info/:slug" element={<_InfoPage />} /></_Routes></_MemoryRouter>);
    await screen.findByRole('heading', { name: 'Información' }); comprobarBanner(container);
  });
});
