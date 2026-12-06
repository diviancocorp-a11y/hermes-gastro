import { supabase } from '../lib/supabase';
import { esVistaPrevia } from '../lib/vistaPrevia';

const ERRORS = new Map([
  ['invalid_contact', 'Revisa tus datos y el consentimiento antes de enviar.'],
  ['too_large', 'Tu solicitud es demasiado extensa. Acorta el mensaje e inténtalo de nuevo.'],
  ['rate_limited', 'Se enviaron varias solicitudes seguidas. Inténtalo más tarde.'],
  ['unavailable', 'No pudimos confirmar el envío de tu solicitud. Inténtalo de nuevo.'],
  ['vista_previa', 'Esta es una vista previa. Si quieres enviar una solicitud, usa el correo de contacto.'],
]);

/** Devuelve el id persistido. Conserva el mismo request_id al reintentar. */
export async function submitFoundationContact(payload) {
  if (esVistaPrevia()) {
    throw Object.assign(new Error(ERRORS.get('vista_previa')), { code: 'vista_previa' });
  }
  let code = 'unavailable';
  try {
    const { data, error } = await supabase.functions.invoke('submit-foundation-contact', { body: payload });
    if (!error && data?.received === true && typeof payload?.request_id === 'string' &&
      data.id === payload.request_id.toLowerCase()) return { id: data.id };
    const response = await error?.context?.json?.();
    if (ERRORS.has(response?.code)) code = response.code;
  } catch {
    // Nunca mostrar respuestas internas ni datos del formulario.
  }
  throw Object.assign(new Error(ERRORS.get(code)), { code });
}
