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
import faustoCartaBarton from "./assets/fausto-carta-barton.webp";
import faustoCurva from "./assets/fausto-curva.webp";
import faustoFenix from "./assets/fausto-fenix-blanco.webp";
import retratoPatete from "./assets/retrato-patete.webp";
import retratoFaustinelli from "./assets/retrato-faustinelli.webp";
import logoGsp from "./assets/gsp-logo-principal.svg";
import logoGspBlanco from "./assets/gsp-logo-blanco.svg";
import separadoresPresentacion from "./assets/separadores-gsp-presentacion.png";

export const IMAGENES = {
  "separadores-presentacion": { src: separadoresPresentacion, ancho: 444, alto: 561, alt: "Cuatro separadores de gas de fondo con tubos metálicos y ranuras laterales, presentados por GSP Tecnole" },
  "campo-operario": { src: campoOperario, ancho: 1200, alto: 1600, alt: "Operario de GSP Tecnole trabajando sobre el cabezal de un pozo petrolero, con casco blanco y overol azul" },
  "campo-cabezal": { src: campoCabezal, ancho: 1280, alto: 960, alt: "Técnico de GSP Tecnole instalando un componente en el cabezal de un pozo, junto a un supervisor de la operadora" },
  "campo-manometro": { src: campoManometro, ancho: 1280, alto: 960, alt: "Manómetro de presión instalado en la línea de un pozo, con sus válvulas y conexiones en acero inoxidable" },
  "campo-linea": { src: campoLinea, ancho: 1280, alto: 960, alt: "Dos manómetros montados sobre una línea de producción en un campo petrolero" },
  "campo-maniobra": { src: campoManiobra, ancho: 1016, alto: 762, alt: "Dos técnicos realizando una maniobra sobre el cabezal de un pozo petrolero" },
  "campo-carta": { src: campoCarta, ancho: 1016, alto: 762, alt: "Carta de registro de presión en un registrador de disco, tomada en campo" },
  "equipo-gsp": { src: equipoGsp, ancho: 1600, alto: 720, alt: "Personal de GSP Tecnole junto a los equipos de taller en la base de operaciones" },
  "fausto-carta-barton": { src: faustoCartaBarton, ancho: 352, alto: 260, alt: "Esquema de un disco de Barton con el trazo de las presiones de apertura y de cierre" },
  "fausto-curva": { src: faustoCurva, ancho: 365, alto: 230, alt: "Curva de presión del ciclo: restauración de presión, producción de gas y producción de petróleo" },
  "fausto-fenix": { src: faustoFenix, ancho: 128, alto: 128, alt: "" },
  "retrato-patete": { src: retratoPatete, ancho: 480, alto: 480, alt: "Retrato del Ing. Johnny Patete" },
  "retrato-faustinelli": { src: retratoFaustinelli, ancho: 126, alto: 134, alt: "Retrato de Jean Faustinelli" },
  "logo-gsp-blanco": { src: logoGspBlanco, ancho: 634, alto: 164, alt: "GSP Tecnole, C.A." },
  "logo-gsp": { src: logoGsp, ancho: 634, alto: 164, alt: "GSP Tecnole, C.A." },
};
