// src/services/platformStorage.js
// Imagenes y musica propias del tenant, guardadas en Cloudflare R2.
//
// Desde el 24/dic/2026 no se sube nada a Supabase Storage: la salida de datos
// de las imagenes publicas agoto el cupo free y Supabase bloqueo el proyecto.
// Ahora el archivo va al worker `dico-upload` (platform/workers/dico-upload),
// que lo guarda en el bucket R2 `dico-media`; R2 no cobra la salida. Se publica
// en https://dico-media.grupodivianco.com/<tenant_id>/<archivo>.
//
// UN bucket para todos, separado por CARPETA `<tenant_id>/`. El path lo arma
// el WORKER, no esta pantalla: verifica el token de Supabase y que el usuario
// sea miembro del tenant (tenant_members), igual que hacian las policies del
// bucket viejo.
//
// Las fotos se comprimen en el navegador antes de subir (comprimirImagen):
// WebP de hasta 1600 px y ~500 KB. El worker rechaza cualquier imagen de mas
// de 1 MB y audio de mas de 5 MB. La validacion de aca es COMODIDAD (mensaje
// inmediato); la barrera real es el worker.

import { supabase } from '../lib/supabase';
import { comprimirImagen } from '../lib/comprimirImagen';

export const URL_SUBIDA = import.meta.env.VITE_MEDIA_UPLOAD_URL || 'https://dico-upload.grupodivianco.com/subir';

export const TIPOS_PERMITIDOS = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
export const EXTS_PERMITIDAS = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
// El favicon es el unico lugar donde un .ico tiene sentido (0091).
const TIPOS_ICO = ['image/x-icon', 'image/vnd.microsoft.icon'];

export const TIPOS_AUDIO = ['audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/ogg', 'audio/wav', 'audio/x-wav'];
export const EXTS_AUDIO = ['mp3', 'm4a', 'aac', 'ogg', 'wav'];

// Lo que acepta el worker despues de comprimir.
export const TAMANO_MAX_IMAGEN = 1024 * 1024;
export const TAMANO_MAX_AUDIO = 5 * 1024 * 1024;
// Lo que se acepta del telefono ANTES de comprimir (una foto de camara).
export const TAMANO_MAX_ORIGINAL = 25 * 1024 * 1024;
// Compatibilidad con quien importaba el tope viejo: es el de la musica.
export const TAMANO_MAX = TAMANO_MAX_AUDIO;

const mb = bytes => (bytes / 1024 / 1024).toFixed(1);

function exigirTenant(tenantId, quien) {
  if (!tenantId) throw new Error(`${quien}: falta tenantId (sin el, la imagen no tiene carpeta)`);
}

/** Devuelve un mensaje de error, o null si el archivo sirve. */
export function validarImagen(file, { permitirIco = false } = {}) {
  if (!file) return 'No se eligió ningún archivo.';
  const ext = (file.name?.split('.').pop() || '').toLowerCase();
  if (permitirIco && ext === 'ico') {
    // Algunos sistemas dejan el type vacio para .ico: se acepta por extension.
    if (file.type && !TIPOS_ICO.includes(file.type)) return 'Ese archivo no parece un .ico.';
    if (file.size > TAMANO_MAX_IMAGEN) return 'El favicon pesa más de 1 MB. Usá uno más chico.';
    return null;
  }
  if (!EXTS_PERMITIDAS.includes(ext)) return 'Ese tipo de archivo no se puede usar. Sacá una foto o elegí un JPG o PNG.';
  if (!TIPOS_PERMITIDOS.includes(file.type)) return 'Ese tipo de archivo no se puede usar. Probá con una foto.';
  // Un GIF no se comprime (perderia la animacion): tiene que llegar liviano.
  if (file.type === 'image/gif' && file.size > TAMANO_MAX_IMAGEN) {
    return `El GIF pesa ${mb(file.size)} MB y el máximo es 1 MB. Probá con uno más corto o una foto.`;
  }
  if (file.size > TAMANO_MAX_ORIGINAL) {
    return `La foto pesa ${mb(file.size)} MB y el máximo es 25 MB. Probá con una más chica.`;
  }
  return null;
}

/** Devuelve un mensaje de error, o null si el archivo de audio sirve. */
export function validarAudio(file) {
  if (!file) return 'No se eligió ningún archivo.';
  const ext = (file.name?.split('.').pop() || '').toLowerCase();
  if (!EXTS_AUDIO.includes(ext)) return 'Ese tipo de archivo no se puede usar. Subí un MP3, M4A, OGG o WAV.';
  if (file.type && !TIPOS_AUDIO.includes(file.type)) return 'Ese archivo no parece un audio. Probá con un MP3.';
  if (file.size > TAMANO_MAX_AUDIO) {
    return `La canción pesa ${mb(file.size)} MB y el máximo es 5 MB. Comprimila o recortala.`;
  }
  return null;
}

function limpiarPrefijo(prefix) {
  return String(prefix).toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 30) || 'img';
}

const MENSAJES = {
  imagen: {
    413: 'La foto sigue siendo muy pesada (máximo 1 MB). Probá con otra foto.',
    415: 'Ese tipo de archivo no se puede usar. Probá con una foto JPG o PNG.',
    otro: 'No se pudo subir la foto. Probá de nuevo.',
  },
  audio: {
    413: 'La canción es muy pesada. El máximo es 5 MB.',
    415: 'Ese tipo de archivo no se puede usar. Probá con un MP3.',
    otro: 'No se pudo subir la canción. Probá de nuevo.',
  },
};

async function enviar(tenantId, prefijo, { blob, tipo, ext }, clase) {
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;
  if (!token) return { __error: 'Tu sesión venció. Volvé a entrar para subir archivos.' };

  const q = new URLSearchParams({ tenant: tenantId, tipo: prefijo, ext });
  let r;
  try {
    r = await fetch(`${URL_SUBIDA}?${q}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': tipo },
      body: blob,
    });
  } catch (e) {
    console.error('platformStorage:', e?.message);
    return { __error: MENSAJES[clase].otro };
  }
  if (r.ok) {
    const cuerpo = await r.json().catch(() => null);
    if (cuerpo?.url) return cuerpo.url;
    return { __error: MENSAJES[clase].otro };
  }
  console.error('platformStorage: status', r.status);
  if (r.status === 401) return { __error: 'Tu sesión venció. Volvé a entrar para subir archivos.' };
  if (r.status === 403) return { __error: 'Tu usuario no puede subir archivos a este negocio.' };
  return { __error: MENSAJES[clase][r.status] || MENSAJES[clase].otro };
}

/**
 * Comprime, sube una imagen y devuelve su URL publica, o `{ __error }`.
 *
 * El nombre lleva timestamp + random (lo pone el worker) y nunca se reusa: la
 * URL de una imagen vieja no cambia de contenido y se cachea un año.
 *
 * @param prefix  solo para reconocer el archivo en el bucket:
 *                'producto', 'ticket', 'logo'... no afecta los permisos.
 */
export async function uploadTenantImage(tenantId, file, { prefix = 'img' } = {}) {
  exigirTenant(tenantId, 'uploadTenantImage');

  const prefijo = limpiarPrefijo(prefix);
  const problema = validarImagen(file, { permitirIco: prefijo === 'favicon' });
  if (problema) return { __error: problema };

  const ext = file.name.split('.').pop().toLowerCase();
  let listo;
  if (ext === 'ico') {
    listo = { blob: file, tipo: file.type || 'image/x-icon', ext: 'ico' };
  } else {
    try {
      listo = await comprimirImagen(file);
    } catch (e) {
      console.error('comprimirImagen:', e?.message);
      return { __error: 'No pudimos leer esa foto. Probá con una JPG o PNG.' };
    }
    if (listo.ext === 'jpeg') listo = { ...listo, ext: 'jpg' };
  }
  if (listo.blob.size > TAMANO_MAX_IMAGEN) {
    return { __error: `La foto quedó en ${mb(listo.blob.size)} MB y el máximo es 1 MB. Probá con otra foto.` };
  }
  return enviar(tenantId, prefijo, listo, 'imagen');
}

/** Sube la musica del catalogo y devuelve su URL publica, o `{ __error }`. */
export async function uploadTenantAudio(tenantId, file) {
  exigirTenant(tenantId, 'uploadTenantAudio');
  const problema = validarAudio(file);
  if (problema) return { __error: problema };

  const ext = file.name.split('.').pop().toLowerCase();
  // Sin type (algunos sistemas lo dejan vacio) el worker lo rechazaria.
  const tipos = { mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', ogg: 'audio/ogg', wav: 'audio/wav' };
  return enviar(tenantId, 'musica', { blob: file, tipo: file.type || tipos[ext], ext }, 'audio');
}
