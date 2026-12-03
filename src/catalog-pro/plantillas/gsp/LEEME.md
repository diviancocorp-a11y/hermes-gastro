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

## Hero con torre de perforacion (guiado por scroll)

`GspHeroPozo.jsx`: la seccion es alta (200svh en movil, 240svh en escritorio) con un
escenario sticky. El progreso `p` (0..1) sale del scroll dentro de la seccion, se escribe
como `--p` en la raiz y `gsp.css` mapea las fases con calc/clamp (tramos en
`gspHeroFases.js`; un test verifica que ambos coincidan). Al volver hacia arriba se rebobina.
Sin la intro (reduced-motion, `?servicio=`, `#ancla`, volver del detalle, sin JS) el hero es
una pantalla en su estado final.

### Cambiar la escena por un video

El video se "scrubea" con el scroll (`currentTime = p * duration`). Para que sea fluido se
codifica todo intra (cada cuadro es clave):

```
ffmpeg -i entrada.mp4 -an -c:v libx264 -g 1 -crf 24 -pix_fmt yuv420p -movflags +faststart -vf scale=1600:-2 hero-16x9.mp4
ffmpeg -i entrada-vertical.mp4 -an -c:v libx264 -g 1 -crf 24 -pix_fmt yuv420p -movflags +faststart -vf scale=900:-2 hero-9x16.mp4
```

Poner `hero-16x9.mp4`, `hero-9x16.mp4` y dos posters (webp) en `assets/`, importarlos en
`GspHeroPozo.jsx` y cambiar la constante:

```
export const VIDEO_HERO = { src, srcMovil, poster, posterMovil };   // null = escena SVG
```

Sin autoplay, sin loop y sin controles; la fuente movil se usa hasta 700 px. Si el video
falla, vuelve a la escena SVG. El video debe terminar en negro (el color del hero).
