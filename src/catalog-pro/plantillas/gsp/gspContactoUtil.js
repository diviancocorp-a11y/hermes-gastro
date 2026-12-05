// src/catalog-pro/plantillas/gsp/gspContactoUtil.js
// Armado del mensaje de WhatsApp del formulario de contacto (puro, sin red).

export const OPCION_FAUSTO = "Fausto Valve";
export const OPCION_OTRO = "Otro";

export const soloDigitos = (v) => String(v ?? "").replace(/\D/g, "");

// Numero valido: solo digitos, con codigo de pais (no empieza con 0) y largo internacional.
// Si no, se usa el de respaldo.
export function numeroWhatsapp(valor, respaldo) {
  const d = soloDigitos(valor);
  return d && !d.startsWith("0") && d.length >= 10 && d.length <= 15 ? d : respaldo;
}

export const urlWhatsapp =(numero, texto) => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;

export function armarTexto({ nombre, empresa, telefono, servicio, mensaje, correo = "" }) {
  return [
    `Hola, soy ${nombre.trim()}${empresa.trim() ? ` de ${empresa.trim()}` : ""}.`,
    `Servicio de interés: ${servicio}.`,
    mensaje.trim(),
    telefono.trim() ? `Mi teléfono: ${telefono.trim()}` : "",
    correo.trim() ? `Mi correo: ${correo.trim()}` : "",
  ].filter(Boolean).join("\n");
}
