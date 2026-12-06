# Plantilla exclusiva `gsp` (GSP Tecnole)

## Audio de apertura (ElevenLabs, 6/dic/2026)

La apertura usa los cinco WAV de ElevenLabs Sound Effects v2 entregados a
48 kHz y 24 bits. El clic en «Abrir compuertas» inicia la animación de los
mecanismos y `assets/gsp-intro-fx.mp3` (estéreo, 48 kHz, 192 kb/s).
La pista conserva los niveles de los WAV y sus topes mecánicos.

| Efecto | Fuente | Inicio | Fin | Referencia |
| --- | --- | ---: | ---: | --- |
| Válvula | `01_giro_valvula.wav` | 0,00 s | 0,66 s | Clic |
| Vapor | `02_vapor.wav` | 0,52 s | 1,37 s | Clic |
| Compuertas | `03_compuertas.wav` | 0,58 s | 1,24 s | Clic |
| Chorro | `04_erupcion_petroleo.wav` | 1,00 s | 3,55 s | Cuadro 24 del MP4 |
| Impacto en la lente | `05_impacto_lente.wav` | 4,125 s | 5,725 s | Cuadro 99 del MP4 |

Los dos efectos de crudo van en una pista AAC estéreo a 48 kHz dentro de
cada MP4. Comparten el reloj de sus imágenes a 24 fps, incluso al pausar
por carga. Ambas reproducciones se detienen al saltar la intro.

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

## Fichas de servicios (6/dic/2026)

El título, la imagen y «Ver ficha técnica» del catálogo abren `?servicio=<slug>`.
La ficha presenta alcance, funcionamiento o condiciones de selección y desde
allí lleva al contacto con el servicio preseleccionado. Se conservan los cinco
servicios y sus URLs.

Las fichas amplían el brief con las presentaciones entregadas por GSP en
`fwdpresentaciones.zip`: `PRESENTA. GSP SENSORES.pptx` (diapositivas 2–5),
`PRESENTA. SEPARADORES.pptx` (2 y 7) y `PRESENTA. GAS LIFT actualizada.pptx`
(2 y 5). Cabillas conserva el alcance del brief, sin especificaciones nuevas.
Las fuentes se anotan junto a los datos de `contenido.js`; los PowerPoint no se
incorporan al repo. No se extrapolan porcentajes de pruebas, la referencia
ambigua «500 Lbs» ni especificaciones de equipos distintos a cada servicio.
La imagen técnica de separadores procede de la diapositiva 4 de
`PRESENTA. SEPARADORES.pptx`; se conserva sin recorte en su ficha.

## Hero con torre de perforación (intro automática)

`GspHeroPozo.jsx` ocupa una pantalla. El video se reproduce al abrir las compuertas, una
vez por sesión, con sus efectos de crudo, en línea y sin bucle. Mientras corre, la portada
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

La versión fotorrealista publicada dura 9,1667 s. Los cuadros clave se
hicieron en Gemini y se animaron con Kling 4.0 en fal (un puente de 3 s de
torre limpia a erupción y un clip principal de 6 s). El montaje en FFmpeg
incluye sacudones en los impactos, saturación a la mitad en la parte de día
y un corte a negro alrededor de 6,45–6,79 s antes de mostrar la torre de noche.

El título, la bajada y los botones están en el DOM desde el primer render.
El cierre nocturno del propio video usa el encuadre alejado de la portada.
La imagen estática se extrae sin pérdida del último fotograma decodificado.
Video e imagen comparten la caja del escenario, por debajo del espacio
reservado al header; las compuertas siguen cubriendo el viewport completo.
Al terminar, el video se retira inmediatamente, sin fundir dos encuadres.
El bloque de texto empieza a los 7,25 s del reloj del video, durante el
escurrimiento, solo con opacidad durante 600 ms, sin desplazarse
ni escalonar el título, la bajada o las acciones.
La cabecera aparece en el mismo fundido del texto y conserva la navegacion bloqueada hasta que termina la intro.
Con movimiento reducido se muestra el estado final sin transición.
Los fondos finales se reencuadraron el 6/dic/2026 para mostrar la corona y
la base completas. En móvil, el texto ocupa el cielo y las acciones el pie.

Los seis archivos de producción viven en `assets/`. Se selecciona el
formato móvil hasta 700 px. Ambos MP4 son H.264, `yuv420p`, a 24 fps con audio AAC
estéreo a 48 kHz. Los pesos están medidos en MB decimales.

| Formato | MP4 | Resolución | Peso | Primer cuadro (WebP) | Último cuadro (WebP) |
| --- | --- | --- | --- | --- | --- |
| Escritorio | `hero-pozo-16x9.mp4` | 960 × 540 | 1,85 MB | `hero-pozo-poster-16x9.webp` | `hero-pozo-final-16x9.webp` |
| Móvil | `hero-pozo-9x16.mp4` | 540 × 960 | 2,12 MB | `hero-pozo-poster-9x16.webp` | `hero-pozo-final-9x16.webp` |

En `GspHeroPozo.jsx`, `VIDEO_HERO` reúne los pares de escritorio y móvil
en `{ src, srcMovil, poster, posterMovil, final, finalMovil }`. El primer
cuadro se usa como póster mientras arranca el video y el último fotograma
exacto como imagen del estado estático. Si `VIDEO_HERO` es `null`, se usa la torre SVG.

### Exportación con FFmpeg

Para reproducción continua, exportar en H.264 con compresión entre cuadros
y `+faststart` para permitir que arranque durante la descarga. Estos ejemplos
parten del máster editado a 1280 × 716. El móvil se recorta del mismo máster
con un encuadre centrado en la torre. Ajustar el CRF según la calidad y el
peso de la nueva exportación. Los ejemplos producen solo imagen: antes de
publicar hay que volver a incorporar la pista AAC de crudo con los tiempos
de la tabla, sin desplazar sus ataques.

```sh
ffmpeg -i master.mp4 -an -c:v libx264 -r 24 -crf 23 -pix_fmt yuv420p -movflags +faststart hero-pozo-16x9.mp4
ffmpeg -i master.mp4 -vf crop=480:716:618:0 -an -c:v libx264 -r 24 -crf 23 -pix_fmt yuv420p -movflags +faststart hero-pozo-9x16.mp4
```

Al reemplazar los MP4, regenerar los WebP del primer cuadro de cada formato
y los finales sin pérdida desde el último fotograma decodificado. Verificar
que imagen y video coincidan en píxeles y caja para no cambiar el tamaño de
la torre al terminar o saltar la intro.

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

## Continuidad móvil y contacto (6/dic/2026)

La válvula y su etiqueta respetan el margen derecho en móvil. Los controles de
cabecera usan iconos discretos con área táctil completa; el menú conserva nombre
accesible y estado expandido. Video, imagen final, texto y cabecera mantienen su
reloj y geometría. El degradado al pie del hero ya está montado durante el video.
Fausto se une al verde del caso mediante un tramo de transición sin texto encima.

El contacto parte de altura cero entre el caso y el pie verdes, sin reservar un
espacio vacío. Al llegar cerca del centro del viewport, su altura crece con el
desplazamiento y separa ambas secciones. Al subir se cierra de forma reversible.
El foco, el toque, el ancla #contacto, la pausa y el movimiento reducido permiten
acceder al formulario completo; sin Web Animations se muestra el formulario
normal. Los detalles de servicio no usan esta apertura.
