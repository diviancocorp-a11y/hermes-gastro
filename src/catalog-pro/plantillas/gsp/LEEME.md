# Plantilla exclusiva `gsp` (GSP Tecnole)

## Audio de apertura (ElevenLabs, 6/dic/2026)

`assets/gsp-intro-fx.mp3` contiene los cinco efectos de ElevenLabs Sound
Effects v2, sin musica, voces ni ambiente continuo. La mezcla arranca al
clic en «Abrir compuertas»: valvula 0,00 s; vapor y compuertas 0,58 s;
erupcion 2,28 s; impacto en lente 4,83 s. Dura 6,65 s y conserva margen
para la musica (pico de referencia -11 dBFS, sin limitador).
La entrega web usa MP3 estereo, 48 kHz, 192 kbps. Los cinco WAV individuales
y la mezcla WAV de 48 kHz/24 bits se entregaron aparte. La sincronizacion
por fotograma queda pendiente de revisar con el video.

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
  logos de cabecera, pie y ficha usan los SVG finales de GSP. El blanco se usa
  sobre oscuro y el principal sobre claro. El fénix
  pequeño de la portada Fausto deriva de `fausto-valve-fenix-propuesta.png`.
- El formulario no guarda nada: arma un texto y abre `wa.me` (numero de
  `settings.whatsapp`, o el de `CONTACTO`).
- **Pie de página:** `GspFooter.jsx` reúne canales de contacto, navegación,
  datos societarios y enlaces a los documentos legales de Dico. Los enlaces
  internos funcionan desde la portada, los servicios y la ficha.
- **Preferencias:** la barra superior muestra los controles de música y animaciones. La música
  usa la preferencia compartida del catálogo si el tenant la tiene habilitada.
  Pausar animaciones libera la intro y guarda esa elección para próximas visitas.
- Test: `src/test/plantillaGsp.test.jsx`.

## Hero con torre de perforación (intro automática)

`GspHeroPozo.jsx` ocupa una pantalla. El video se reproduce al cargar, una
vez por sesión, silenciado, en línea y sin bucle. Mientras corre, la portada
permanece arriba. «Saltar intro» desbloquea el desplazamiento, igual que el
final del video o una salida de respaldo.
`PlantillaGsp.jsx` habilita la intro al entrar arriba de la portada, sin ancla
y con el movimiento permitido. Los enlaces de detalle (`?servicio=<slug>`)
abren su propia vista. Al volver del detalle o navegar con Atrás/Adelante,
la portada se muestra en su estado final.

El intento de reproducción se marca en `sessionStorage` con `gsp-intro-vista`.
Para volver a ver la intro durante una prueba, borrar esa clave y recargar
arriba de la portada sin ancla. Para ver directamente la portada estática,
abrirla con un ancla o activar `prefers-reduced-motion: reduce`.

«Saltar intro» muestra el último cuadro como imagen, revela el texto y lleva
el foco al título. Durante la intro, la navegación y las acciones del catálogo
se habilitan al terminar o al saltar. El estado estático también se usa si
`play()` falla, si cambia el ancla, si se activa el movimiento reducido,
si pasan 5 s sin que el video arranque
o si la intro sigue activa a los 16 s. Al terminar, el video se retira y deja
visible la imagen del último cuadro, que se carga desde el principio. Si el
botón tenía foco al desaparecer, el foco pasa al título.

### El video de la escena

La versión fotorrealista del 4/dic/2026 dura 9,04 s. Los cuadros clave se
hicieron en Gemini y se animaron con Kling 4.0 en fal (un puente de 3 s de
torre limpia a erupción y un clip principal de 6 s). El montaje en FFmpeg
incluye sacudones en los impactos, saturación a la mitad en la parte de día
y un corte a negro alrededor de 6,45–6,79 s antes de mostrar la torre de noche.

El título, la bajada y los botones están en el DOM desde el primer render.
Durante la intro, el título empieza a aparecer cuando el reloj del video
llega a `TITULO_EN_S` (6,45 s). La transición de la bajada y los botones
empieza 500 ms después. Si se reedita el video, ajustar `TITULO_EN_S` al
inicio del negro y conservar un cierre oscuro para que el texto se lea.

Los seis archivos de producción viven en `assets/`. Se selecciona el
formato móvil hasta 700 px. Ambos MP4 son H.264, `yuv420p`, a 24 fps y sin
audio. Los pesos están medidos en MB decimales.

| Formato | MP4 | Resolución | Peso | Primer cuadro (WebP) | Último cuadro (WebP) |
| --- | --- | --- | --- | --- | --- |
| Escritorio | `hero-pozo-16x9.mp4` | 1280 × 716 | 1,73 MB | `hero-pozo-poster-16x9.webp` | `hero-pozo-final-16x9.webp` |
| Móvil | `hero-pozo-9x16.mp4` | 480 × 716 | 0,92 MB | `hero-pozo-poster-9x16.webp` | `hero-pozo-final-9x16.webp` |

En `GspHeroPozo.jsx`, `VIDEO_HERO` reúne los pares de escritorio y móvil
en `{ src, srcMovil, poster, posterMovil, final, finalMovil }`. El primer
cuadro se usa como póster mientras arranca el video y el último como imagen
del estado estático. Si `VIDEO_HERO` es `null`, se usa la torre SVG.

### Exportación con FFmpeg

Para reproducción continua, exportar en H.264 con compresión entre cuadros
y `+faststart` para permitir que arranque durante la descarga. Estos ejemplos
parten del máster editado a 1280 × 716. El móvil se recorta del mismo máster
con un encuadre centrado en la torre. Ajustar el CRF según la calidad y el
peso de la nueva exportación.

```sh
ffmpeg -i master.mp4 -an -c:v libx264 -r 24 -crf 23 -pix_fmt yuv420p -movflags +faststart hero-pozo-16x9.mp4
ffmpeg -i master.mp4 -vf crop=480:716:618:0 -an -c:v libx264 -r 24 -crf 23 -pix_fmt yuv420p -movflags +faststart hero-pozo-9x16.mp4
```

Al reemplazar los MP4, regenerar los WebP del primer y último cuadro de cada
formato. Revisar que el título entre sobre el negro y que el cierre del MP4
coincida con la imagen que se muestra al saltar la intro.

### Fuentes e historial

Las fuentes y los cuadros de trabajo se guardan localmente en
`platform/brand/gsp-hero/`, fuera del control de versiones. La versión
anterior salía de Blender. `scripts/gsp-blender-secuencia.py` renderiza 120
cuadros por formato (5 s a 24 fps), con cámara fija y trayectorias fijas
para el crudo.

```
blender --background --python scripts/gsp-blender-secuencia.py -- --out platform/brand/gsp-hero/secuencia --formato 16x9
blender --background --python scripts/gsp-blender-secuencia.py -- --out platform/brand/gsp-hero/secuencia --formato 9x16
```
