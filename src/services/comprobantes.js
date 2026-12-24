// src/services/comprobantes.js
// Comprobante de pago del checkout (transferencia / Mercado Pago manual).
//
// Va al worker dico-upload, que lo guarda en el bucket R2 PRIVADO
// `dico-comprobantes` (migracion 0165). El cliente es invitado: no hay token,
// y quien decide si el pedido admite comprobante es la base
// (reservar_comprobante). Un comprobante muestra datos bancarios, asi que no
// tiene URL publica: el negocio lo ve con verComprobante, con su sesion.
//
// Hasta 0165 se subia al bucket `receipts` de Supabase, que no existe: el
// comprobante se perdia siempre sin que nadie se enterara.

import { supabase } from '../lib/supabase';
import { comprimirImagen } from '../lib/comprimirImagen';
import { URL_SUBIDA } from './platformStorage';

const URL_COMPROBANTE = URL_SUBIDA.replace(/\/subir$/, '/comprobante');
export const MAX_IMAGEN = 1024 * 1024;
export const MAX_PDF = 2 * 1024 * 1024;

/**
 * Sube el comprobante del pedido recien creado. Devuelve true o un mensaje
 * de error en castellano. Nunca tira: el pedido ya existe y no se deshace.
 */
export async function subirComprobantePedido(orderId, file) {
  if (!orderId || !file) return 'Falta el comprobante.';
  let cuerpo = file;
  let tipo = file.type;
  try {
    if (tipo === 'application/pdf' || /\.pdf$/i.test(file.name || '')) {
      tipo = 'application/pdf';
      if (file.size > MAX_PDF) return 'El PDF pesa más de 2 MB. Mandá una foto del comprobante.';
    } else if (tipo?.startsWith('image/')) {
      const listo = await comprimirImagen(file);
      cuerpo = listo.blob;
      tipo = listo.tipo;
      if (cuerpo.size > MAX_IMAGEN) return 'La foto del comprobante es muy pesada. Probá con otra.';
    } else {
      return 'Subí una foto o un PDF del comprobante.';
    }
    const r = await fetch(`${URL_COMPROBANTE}?order=${encodeURIComponent(orderId)}`, {
      method: 'POST', headers: { 'Content-Type': tipo }, body: cuerpo,
    });
    if (r.ok) return true;
    if (r.status === 409) return 'Este pedido ya tiene comprobante.';
    if (r.status === 413) return 'El comprobante es muy pesado.';
    return 'No se pudo subir el comprobante. Mandáselo al negocio por WhatsApp.';
  } catch (e) {
    console.warn('subirComprobantePedido:', e?.message);
    return 'No se pudo subir el comprobante. Mandáselo al negocio por WhatsApp.';
  }
}

/**
 * Para el panel: trae el comprobante de un pedido con la sesion del miembro y
 * devuelve una URL local (blob:) para mostrarlo, o null si no hay.
 * Quien llame revoca la URL con URL.revokeObjectURL cuando deja de mostrarla.
 */
export async function verComprobante(orderId) {
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;
  if (!token || !orderId) return null;
  const r = await fetch(`${URL_COMPROBANTE}?order=${encodeURIComponent(orderId)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!r.ok) return null;
  return URL.createObjectURL(await r.blob());
}
