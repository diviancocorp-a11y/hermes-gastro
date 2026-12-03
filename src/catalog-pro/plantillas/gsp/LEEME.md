# Plantilla exclusiva `gsp` (GSP Tecnole)

Web de una pagina con los servicios petroleros de GSP Tecnole, con vista de
detalle por servicio (`?servicio=<slug>`). Sin carrito, precios ni pagos. Solo
la usa el tenant `gsptecnole` (ver `PLANTILLAS_EXCLUSIVAS`).

- **Contenido (el dato):** `contenido.js`. Los componentes no escriben textos de
  negocio; lo que falta confirmar con GSP esta en `PENDIENTES_DE_CONFIRMAR`.
- **Imagenes:** `assets/` (ya optimizadas), mapeadas por nombre en `imagenes.js`.
- **Pantalla:** `PlantillaGsp.jsx`; `GspFausto.jsx` (seccion Fausto Valve),
  `GspContacto.jsx` + `gspContactoUtil.js` (formulario que abre WhatsApp),
  `GspPartes.jsx` (imagen y grafico de barras SVG con tabla equivalente).
- **Estilos:** `gsp.css`, todo bajo `.plantilla-gsp`. Tipografia: Bebas Neue
  (titulos y cifras) y DM Sans (texto), ambas de la lista cerrada de la plataforma.
- El formulario no guarda nada: arma un texto y abre `wa.me` (numero de
  `settings.whatsapp`, o el de `CONTACTO`).
- Test: `src/test/plantillaGsp.test.jsx`.
