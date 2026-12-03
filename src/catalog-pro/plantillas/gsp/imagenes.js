// src/catalog-pro/plantillas/gsp/imagenes.js
// Mapa nombre -> {src, ancho, alto, alt}. Los nombres son los de los campos
// `imagen` y `foto` de contenido.js. Medidas reales de cada webp.
import campoOperario from "./assets/campo-operario.webp";
import campoCabezal from "./assets/campo-cabezal.webp";
import campoManometro from "./assets/campo-manometro.webp";
import campoLinea from "./assets/campo-linea.webp";
import campoManiobra from "./assets/campo-maniobra.webp";
import campoCarta from "./assets/campo-carta.webp";
import equipoGsp from "./assets/equipo-gsp.webp";
import faustoRender from "./assets/fausto-render.webp";
import faustoPozo from "./assets/fausto-pozo.webp";
import faustoHerramienta from "./assets/fausto-herramienta.webp";
import faustoCartaBarton from "./assets/fausto-carta-barton.webp";
import faustoCurva from "./assets/fausto-curva.webp";
import faustoFenix from "./assets/fausto-fenix.webp";
import retratoPatete from "./assets/retrato-patete.webp";
import retratoFaustinelli from "./assets/retrato-faustinelli.webp";
import logoGsp from "./assets/logo-gsp.webp";

export const IMAGENES = {
  "campo-operario": { src: campoOperario, ancho: 1200, alto: 1600, alt: "Operario de GSP Tecnole trabajando sobre el cabezal de un pozo petrolero, con casco blanco y overol azul" },
  "campo-cabezal": { src: campoCabezal, ancho: 1280, alto: 960, alt: "Técnico de GSP Tecnole instalando un componente en el cabezal de un pozo, junto a un supervisor de la operadora" },
  "campo-manometro": { src: campoManometro, ancho: 1280, alto: 960, alt: "Manómetro de presión instalado en la línea de un pozo, con sus válvulas y conexiones en acero inoxidable" },
  "campo-linea": { src: campoLinea, ancho: 1280, alto: 960, alt: "Dos manómetros montados sobre una línea de producción en un campo petrolero" },
  "campo-maniobra": { src: campoManiobra, ancho: 1016, alto: 762, alt: "Dos técnicos realizando una maniobra sobre el cabezal de un pozo petrolero" },
  "campo-carta": { src: campoCarta, ancho: 1016, alto: 762, alt: "Carta de registro de presión en un registrador de disco, tomada en campo" },
  "equipo-gsp": { src: equipoGsp, ancho: 1600, alto: 720, alt: "Personal de GSP Tecnole junto a los equipos de taller en la base de operaciones" },
  "fausto-render": { src: faustoRender, ancho: 1400, alto: 1204, alt: "Render 3D de la instalación de la Fausto Valve en superficie, conectada al cabezal y a la línea de producción" },
  "fausto-pozo": { src: faustoPozo, ancho: 683, alto: 910, alt: "Instalación real de la Fausto Valve en el cabezal de un pozo" },
  "fausto-herramienta": { src: faustoHerramienta, ancho: 1000, alto: 450, alt: "Render de la herramienta Fausto Valve, un cuerpo cilíndrico de acero con conexión roscada" },
  "fausto-carta-barton": { src: faustoCartaBarton, ancho: 352, alto: 260, alt: "Esquema de un disco de Barton con el trazo de las presiones de apertura y de cierre" },
  "fausto-curva": { src: faustoCurva, ancho: 365, alto: 230, alt: "Curva de presión del ciclo: restauración de presión, producción de gas y producción de petróleo" },
  "fausto-fenix": { src: faustoFenix, ancho: 394, alto: 376, alt: "Logo de la Fausto Valve: un fénix azul y naranja sobre una válvula" },
  "retrato-patete": { src: retratoPatete, ancho: 480, alto: 480, alt: "Retrato del Ing. Johnny Patete" },
  "retrato-faustinelli": { src: retratoFaustinelli, ancho: 126, alto: 134, alt: "Retrato de Jean Faustinelli" },
  "logo-gsp": { src: logoGsp, ancho: 760, alto: 290, alt: "GSP Tecnole, C.A." },
};
