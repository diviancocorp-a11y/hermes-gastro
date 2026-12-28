// Identidad fija de CDM: la portada y su 404 no dependen de que la base responda.
export const LOGO_CDM = '/brand/cdm/logo.svg';
export const AVATAR_CDM = '/brand/cdm/avatar.svg';

/** Datos para applyTenantHead. `color` sale del token violeta de cdm-streaming.css. */
export const cabezaCdm = (color) => ({
  biz_name: 'CDM',
  slogan: 'La isla tiene tema',
  description: 'Un proyecto de streaming y entretenimiento desde Isla de Margarita, Venezuela. Conversación, humor y cultura. Estamos preparando el canal.',
  logo_color: color,
  logo_url: LOGO_CDM,
  favicon_url: AVATAR_CDM,
  catalog_theme: 'carbon',
  __slug: 'cdm',
});
