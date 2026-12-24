// src/lib/comprimirImagen.js
// Achica una foto en el navegador ANTES de subirla (regla de Ricky, 24/dic/2026:
// las imagenes del catalogo no pueden ser pesadas).
//
// Una foto de telefono pesa 3 a 8 MB y mide 4000 px. En el catalogo se ve a
// 400-800 px. Subirla tal cual hace lento el catalogo para el cliente y gasta
// salida de datos en cada visita. Aca se lleva a WebP de hasta 1600 px por lado
// y se baja la calidad hasta que pese META_BYTES o menos.
//
// No se toca: GIF (perderia la animacion) ni .ico (el favicon). Esos tienen que
// llegar livianos de origen; el worker de subida rechaza mas de 1 MB.

export const LADO_MAX = 1600;
export const META_BYTES = 500 * 1024;
// Debajo de esto, si ya es JPG o WebP y no es enorme en pixeles, se sube tal
// cual: recomprimir una foto chica solo le saca calidad.
const YA_LIVIANA = 300 * 1024;

const PASOS = [
  { lado: LADO_MAX, calidad: 0.82 },
  { lado: LADO_MAX, calidad: 0.7 },
  { lado: 1280, calidad: 0.7 },
  { lado: 1024, calidad: 0.62 },
  { lado: 800, calidad: 0.55 },
];

function aBlob(canvas, tipo, calidad) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(b => (b ? resolve(b) : reject(new Error('toBlob vacio'))), tipo, calidad);
  });
}

async function leer(file) {
  if (typeof createImageBitmap === 'function') {
    return createImageBitmap(file, { imageOrientation: 'from-image' });
  }
  // Navegadores viejos: <img> con object URL.
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Devuelve { blob, tipo, ext } listo para subir.
 * Tira error si el navegador no puede leer la imagen (por ejemplo HEIC fuera
 * de Safari): la pantalla muestra un mensaje y no se sube nada.
 */
export async function comprimirImagen(file) {
  const tipoOriginal = file.type;
  if (tipoOriginal === 'image/gif' || /\.ico$/i.test(file.name || '')) {
    return { blob: file, tipo: tipoOriginal || 'image/x-icon', ext: (file.name.split('.').pop() || '').toLowerCase() };
  }

  const imagen = await leer(file);
  const ancho = imagen.width;
  const alto = imagen.height;
  const ladoMayor = Math.max(ancho, alto);

  if (file.size <= YA_LIVIANA && ladoMayor <= LADO_MAX && ['image/jpeg', 'image/webp'].includes(tipoOriginal)) {
    imagen.close?.();
    return { blob: file, tipo: tipoOriginal, ext: tipoOriginal === 'image/webp' ? 'webp' : 'jpg' };
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  let mejor = null;
  try {
    for (const paso of PASOS) {
      const escala = Math.min(1, paso.lado / ladoMayor);
      canvas.width = Math.max(1, Math.round(ancho * escala));
      canvas.height = Math.max(1, Math.round(alto * escala));
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(imagen, 0, 0, canvas.width, canvas.height);
      let blob = await aBlob(canvas, 'image/webp', paso.calidad);
      // Safari viejo no codifica WebP y devuelve PNG: ahi va JPEG, salvo que
      // el original sea PNG (logos con transparencia), que se queda en PNG.
      if (blob.type !== 'image/webp') {
        blob = tipoOriginal === 'image/png' ? await aBlob(canvas, 'image/png') : await aBlob(canvas, 'image/jpeg', paso.calidad);
      }
      if (!mejor || blob.size < mejor.size) mejor = blob;
      if (blob.size <= META_BYTES) break;
    }
  } finally {
    imagen.close?.();
  }
  const tipo = mejor.type || 'image/webp';
  const ext = tipo === 'image/webp' ? 'webp' : tipo === 'image/png' ? 'png' : 'jpg';
  return { blob: mejor, tipo, ext };
}
