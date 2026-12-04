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
- **Ficha de Fausto:** `?servicio=ficha-fausto`, con `GspFichaFausto.jsx` y
  datos de `FAUSTO`. El PDF de `assets/fausto-valve-ficha-tecnica.pdf` sale de
  imprimir esa vista en Chromium en A4 (márgenes de 13 mm arriba y abajo,
  14 mm a los lados y fondos habilitados). Volver a exportarlo si cambia la ficha.
- **Estilos:** `gsp.css`, todo bajo `.plantilla-gsp`. Tipografía local en WOFF2, con licencias OFL junto a los binarios. Saira 600
  para títulos, IBM Plex Sans para texto e IBM Plex Mono 400 para datos. Los
  logos de cabecera y ficha son derivados raster del PNG aprobado. El fénix
  pequeño de la portada Fausto deriva de `fausto-valve-fenix-propuesta.png`.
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

### El video de la escena

El video se "scrubea" con el scroll (`currentTime = p * duration`). Hoy es fotorrealista
(4/dic/2026, 720p, 9 s): cuadros clave hechos en Gemini, animados con Kling 4.0 en fal (un
puente de 3 s torre limpia -> erupcion y el clip principal de 6 s), y editado con ffmpeg
(sacudon en cada impacto, negro puro entre 6,45 y 6,75 s, saturacion a la mitad en la parte
de dia). Las fuentes y los cuadros quedan fuera del repo, en `platform/brand/gsp-hero/`.
El movil NO es un vertical generado: es un recorte 480x716 del mismo 16:9, centrado en la
torre (`-vf crop=480:716:618:0`). La version anterior salia de Blender:
`scripts/gsp-blender-secuencia.py` renderiza 120 cuadros (5 s a 24 fps) por formato, con la
misma camara fija y el crudo animado con trayectorias fijas (al ir para atras no cambia nada).

```
blender --background --python scripts/gsp-blender-secuencia.py -- --out platform/brand/gsp-hero/secuencia --formato 16x9
blender --background --python scripts/gsp-blender-secuencia.py -- --out platform/brand/gsp-hero/secuencia --formato 9x16
```

Para que el scrub sea fluido (tambien en Safari) se codifica todo intra, sin cuadros B:

```
ffmpeg -framerate 24 -i 16x9/%04d.png -an -c:v libx264 -profile:v high -g 1 -bf 0 -r 24 -crf 26 -pix_fmt yuv420p -movflags +faststart hero-16x9.mp4
ffmpeg -framerate 24 -i 9x16/%04d.png -an -c:v libx264 -profile:v high -g 1 -bf 0 -r 24 -crf 27 -pix_fmt yuv420p -movflags +faststart hero-9x16.mp4
```

Si el video viene de otro lado (fal, Higgsfield), el mismo comando con `-i entrada.mp4` y
`-vf scale=1600:-2` (900 para el vertical). Comprobar que todos los cuadros son I:
`ffprobe -v error -select_streams v -show_entries frame=pict_type -of csv hero-16x9.mp4 | sort | uniq -c`.
Objetivo de peso: menos de 4 MB el de escritorio y 2 MB el movil (hoy 3.6 y 1.6 MB).

Los archivos van en `assets/` (`hero-pozo-16x9.mp4`, `hero-pozo-9x16.mp4` y sus posters
webp, el primer cuadro) y se importan en `GspHeroPozo.jsx`:

```
export const VIDEO_HERO = { src, srcMovil, poster, posterMovil };   // null = escena SVG
```

Sin autoplay, sin loop y sin controles; la fuente movil se usa hasta 700 px. Si el video
falla, vuelve a la escena SVG. Con reduced-motion no se carga. El video tiene que pasar por
negro cerca de p = 0.72 (cuando entra el h1, ver `FASES`) y terminar oscuro, para que el
texto se lea encima.
