// Identidad fija de CDM TV: la portada y su 404 no dependen de que la base responda.
export const LOGO_CDM = '/brand/cdm/logo.svg';
/** Sin la burbuja TV: a menos de 180 px no se lee (manual de CDM TV, lamina 02). */
export const LOGO_CDM_SOLO = '/brand/cdm/logo-solo.svg';
export const AVATAR_CDM = '/brand/cdm/avatar.svg';
// Usuario confirmado por Ricky el 22/dic/2026. Settings guarda otra cuenta (cdm.tv).
export const INSTAGRAM_CDM = 'https://www.instagram.com/somoscdmtv/';

/** Datos para applyTenantHead. `color` sale del token de tinta de cdm-streaming.css. */
export const cabezaCdm = (color) => ({
  biz_name: 'CDM TV',
  slogan: 'La isla tiene tema',
  description: 'Un canal en vivo para conversar, reírnos y encontrarnos desde la isla de Margarita, Venezuela. Estamos preparando el primer programa.',
  logo_color: color,
  logo_url: LOGO_CDM,
  favicon_url: AVATAR_CDM,
  catalog_theme: 'carbon',
  __slug: 'cdm',
});
