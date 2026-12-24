// platform/workers/dico-upload/worker.js — Cloudflare Worker `dico-upload`.
//
// Las fotos y la musica de los tenants viven en R2 (bucket `dico-media`), no en
// Supabase Storage: R2 no cobra la salida y Supabase free corta el proyecto
// cuando la salida pasa el cupo (dic/2026 lo bloqueo dos semanas). Se publican
// en https://dico-media.grupodivianco.com/<tenant_id>/<archivo>.
//
// Este worker es la UNICA puerta de escritura. El navegador no tiene claves de
// R2: manda el archivo con su token de Supabase y aca se decide:
//   1. el token es valido (GET /auth/v1/user),
//   2. el usuario es miembro del tenant (tenant_members, que su RLS solo le
//      deja ver si lo es: misma regla que tenia el bucket tenant-images),
//   3. tipo, extension, bytes reales del archivo y peso.
// El path lo arma el worker: nadie elige la carpeta de otro tenant.
//
// Topes: imagen 1 MB, audio 3 MB. El panel comprime las fotos antes de subir
// (src/lib/comprimirImagen.js), asi que en la practica llegan muy por debajo.
//
// Deploy: API de Cloudflare (PUT /workers/scripts/dico-upload) con binding R2
// MEDIA=dico-media y las vars de abajo. Dominio: dico-upload.grupodivianco.com.

const TIPOS_IMAGEN = {
  'image/jpeg': ['jpg', 'jpeg'], 'image/png': ['png'], 'image/webp': ['webp'], 'image/gif': ['gif'],
  'image/x-icon': ['ico'], 'image/vnd.microsoft.icon': ['ico'],
};
const TIPOS_AUDIO = {
  'audio/mpeg': ['mp3'], 'audio/mp3': ['mp3'], 'audio/mp4': ['m4a'], 'audio/x-m4a': ['m4a'],
  'audio/aac': ['aac'], 'audio/ogg': ['ogg'], 'audio/wav': ['wav'], 'audio/x-wav': ['wav'],
};
export const MAX_IMAGEN = 1024 * 1024;
export const MAX_AUDIO = 3 * 1024 * 1024;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Max-Age': '86400',
};

function json(status, body) {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
}

const empieza = (b, bytes, desde = 0) => bytes.every((x, i) => b[desde + i] === x);
const ascii = s => [...s].map(c => c.charCodeAt(0));

// Los primeros bytes dicen que es el archivo de verdad, diga lo que diga el header.
export function contenidoCoincide(tipo, b) {
  switch (tipo) {
    case 'image/jpeg': return empieza(b, [0xff, 0xd8, 0xff]);
    case 'image/png': return empieza(b, [0x89, 0x50, 0x4e, 0x47]);
    case 'image/gif': return empieza(b, ascii('GIF8'));
    case 'image/webp': return empieza(b, ascii('RIFF')) && empieza(b, ascii('WEBP'), 8);
    case 'image/x-icon': case 'image/vnd.microsoft.icon': return empieza(b, [0, 0, 1, 0]);
    case 'audio/mpeg': case 'audio/mp3': return empieza(b, ascii('ID3')) || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0);
    case 'audio/mp4': case 'audio/x-m4a': return empieza(b, ascii('ftyp'), 4);
    case 'audio/aac': return empieza(b, ascii('ID3')) || (b[0] === 0xff && (b[1] & 0xf6) === 0xf0);
    case 'audio/ogg': return empieza(b, ascii('OggS'));
    case 'audio/wav': case 'audio/x-wav': return empieza(b, ascii('RIFF')) && empieza(b, ascii('WAVE'), 8);
    default: return false;
  }
}

async function usuario(env, token) {
  const r = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: env.SUPABASE_KEY, Authorization: `Bearer ${token}` },
  });
  if (!r.ok) return null;
  const u = await r.json().catch(() => null);
  return u?.id && UUID.test(u.id) ? u.id : null;
}

async function esMiembro(env, token, tenantId, userId) {
  const q = `select=tenant_id&tenant_id=eq.${tenantId}&user_id=eq.${userId}&limit=1`;
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/tenant_members?${q}`, {
    headers: { apikey: env.SUPABASE_KEY, Authorization: `Bearer ${token}`, Accept: 'application/json' },
  });
  if (!r.ok) return false;
  const filas = await r.json().catch(() => []);
  return Array.isArray(filas) && filas.length === 1;
}

async function subir(request, env) {
  const url = new URL(request.url);
  const tenantId = url.searchParams.get('tenant') || '';
  const prefijo = (url.searchParams.get('tipo') || 'img').toLowerCase();
  const ext = (url.searchParams.get('ext') || '').toLowerCase();
  const tipo = (request.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
  const token = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');

  if (!UUID.test(tenantId)) return json(400, { error: 'tenant_invalido' });
  if (!/^[a-z0-9-]{1,30}$/.test(prefijo)) return json(400, { error: 'tipo_invalido' });
  const esImagen = tipo in TIPOS_IMAGEN;
  const esAudio = tipo in TIPOS_AUDIO;
  if (!esImagen && !esAudio) return json(415, { error: 'formato_no_permitido' });
  if (!(esImagen ? TIPOS_IMAGEN : TIPOS_AUDIO)[tipo].includes(ext)) return json(415, { error: 'formato_no_permitido' });
  const max = esImagen ? MAX_IMAGEN : MAX_AUDIO;
  const declarado = Number(request.headers.get('Content-Length') || 0);
  if (declarado > max) return json(413, { error: 'muy_pesado', max });
  if (!token) return json(401, { error: 'sin_sesion' });

  const userId = await usuario(env, token);
  if (!userId) return json(401, { error: 'sin_sesion' });
  if (!(await esMiembro(env, token, tenantId, userId))) return json(403, { error: 'sin_permiso' });

  const cuerpo = new Uint8Array(await request.arrayBuffer());
  if (!cuerpo.length) return json(400, { error: 'vacio' });
  if (cuerpo.length > max) return json(413, { error: 'muy_pesado', max });
  if (!contenidoCoincide(tipo, cuerpo)) return json(415, { error: 'formato_no_permitido' });

  const azar = crypto.getRandomValues(new Uint8Array(4)).reduce((s, x) => s + x.toString(36).padStart(2, '0'), '').slice(0, 6);
  const clave = `${tenantId}/${prefijo}-${Date.now()}-${azar}.${ext}`;
  await env.MEDIA.put(clave, cuerpo, {
    httpMetadata: { contentType: tipo, cacheControl: 'public, max-age=31536000, immutable' },
    customMetadata: { subidoPor: userId },
  });
  return json(200, { url: `${env.PUBLIC_URL}/${clave}`, clave, bytes: cuerpo.length });
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const { pathname } = new URL(request.url);
    if (request.method === 'GET' && pathname === '/') return json(200, { ok: true });
    if (request.method === 'POST' && pathname === '/subir') {
      try { return await subir(request, env); } catch (e) {
        console.error('dico-upload', e?.message);
        return json(500, { error: 'fallo_interno' });
      }
    }
    return json(404, { error: 'no_existe' });
  },
};
