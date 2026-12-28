// src/lib/ogTenants.js
// Tarjetas de vista previa (og:image) de los sitios con identidad propia.
// Las genera scripts/generar-og-tenants.mjs en public/brand/og/<archivo>; las
// usa api/og.js, y un test comprueba que cada archivo exista y mida 1200x630.
//
// `version` va en la URL (?v=): WhatsApp y Facebook cachean la imagen por URL,
// asi que al regenerar una tarjeta hay que subirla.
// `respaldo` es la identidad que ve el bot si la base no responde (cuota, caida).
// Solo para sitios de marca fija: sin el, api/og.js cae a la tarjeta de Dico.
// Orden en api/og.js (nunca un SVG): og_image_url que el dueno eligio en
// Personalizacion, esta tarjeta, cover_url y logo_url del tenant.

export const OG_ANCHO = 1200;
export const OG_ALTO = 630;

export const OG_TENANTS = {
  gsptecnole: {
    archivo: 'gsptecnole.jpg',
    version: 2,
    alt: 'GSP Tecnole: más de 20 años de experiencia en levantamiento artificial y producción de pozos, con una torre de perforación de noche',
  },
  cdm: {
    archivo: 'cdm.png',
    version: 2,
    alt: 'CDM TV: la isla tiene tema',
    respaldo: {
      name: 'CDM TV',
      slogan: 'La isla tiene tema. Un canal de streaming en preparación, desde Margarita, Venezuela.',
      logo_color: '#632bff',
    },
  },
  ciudadanosdelmundo: {
    archivo: 'ciudadanosdelmundo.jpg',
    version: 7,
    alt: 'Fundación Ciudadanos del Mundo: un mundo que se encuentra, sobre una vista de Caracas y el Ávila',
  },
};
