// Se completa solo con la direccion confirmada del canal.
export const CORREO_CDM = '';
// Usuario confirmado por Ricky el 22/dic/2026. Manda sobre settings, que guarda
// otra cuenta (cdm.tv), y sigue visible si la base no responde.
export const INSTAGRAM_CDM = 'somoscdmtv';

const REDES = {
  instagram: { base: 'https://www.instagram.com/', hosts: ['instagram.com', 'www.instagram.com'] },
  facebook: { base: 'https://www.facebook.com/', hosts: ['facebook.com', 'www.facebook.com', 'm.facebook.com'] },
  youtube: { base: 'https://www.youtube.com/@', hosts: ['youtube.com', 'www.youtube.com', 'youtu.be'] },
  tiktok: { base: 'https://www.tiktok.com/@', hosts: ['tiktok.com', 'www.tiktok.com'] },
};

export function enlaceSocial(red, valor) {
  const config = REDES[red];
  const entrada = String(valor || '').trim();
  if (!config || !entrada) return null;
  if (/^@?[a-zA-Z0-9._-]+$/.test(entrada)) {
    return `${config.base}${entrada.replace(/^@/, '')}`;
  }
  try {
    const url = new URL(/^https?:\/\//i.test(entrada) ? entrada : `https://${entrada}`);
    if (url.protocol !== 'https:' || !config.hosts.includes(url.hostname.toLowerCase()) || url.username || url.password || url.port) return null;
    if (url.pathname === '/' || !url.pathname) return null;
    return url.href;
  } catch { return null; }
}

export function enlaceCorreo(valor, asunto = '') {
  const correo = String(valor || '').trim();
  if (!/^[a-zA-Z0-9._+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(correo)) return null;
  return `mailto:${correo}${asunto ? `?subject=${encodeURIComponent(asunto)}` : ''}`;
}

export function contactosCdm(settings = {}, correo = CORREO_CDM) {
  return [
    { id: 'correo', nombre: 'Correo', href: enlaceCorreo(correo) },
    { id: 'instagram', nombre: 'Instagram', href: enlaceSocial('instagram', INSTAGRAM_CDM) },
    { id: 'facebook', nombre: 'Facebook', href: enlaceSocial('facebook', settings.facebook) },
    { id: 'youtube', nombre: 'YouTube', href: enlaceSocial('youtube', settings.youtube) },
    { id: 'tiktok', nombre: 'TikTok', href: enlaceSocial('tiktok', settings.tiktok) },
  ];
}
