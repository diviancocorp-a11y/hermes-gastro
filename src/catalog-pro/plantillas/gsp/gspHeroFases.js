// src/catalog-pro/plantillas/gsp/gspHeroFases.js
// Mapeo puro scroll -> progreso -> fases del hero. gsp.css repite estos tramos con
// calc/clamp sobre --p (hay un test que los compara): si cambias uno, cambia el otro.

// Respaldo del alto del header; la fuente es --g-header en gsp.css (el JS la lee).
export const ALTO_HEADER_PX = 72;

// Tramos [desde, hasta] de p en que ocurre cada fase.
export const FASES = {
  chorro: [0.05, 0.35],
  gotas: [0.2, 0.6],
  tinta: [0.35, 0.7],
  fondo: [0.68, 0.7],
  torre: [0.6, 0.8],
  h1: [0.72, 0.88],
  bajada: [0.8, 0.95],
  deslizar: [0.02, 0.08],
};

export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const tramo = (p, [a, b]) => clamp01((p - a) / (b - a));

/**
 * Progreso 0..1 de la seccion alta del hero. El escenario es sticky a `header` px y mide
 * `altoEscenario`; el recorrido es el alto de la seccion menos el del escenario.
 */
export function progresoDeScroll(top, alto, altoEscenario, header = ALTO_HEADER_PX) {
  const recorrido = alto - altoEscenario;
  if (!(recorrido > 0)) return 1;
  return clamp01((header - top) / recorrido);
}

/** Estado visual de cada fase para un progreso p (lo mismo que calcula el CSS). */
export function fasesDeProgreso(p) {
  return {
    chorro: tramo(p, FASES.chorro),
    gotas: tramo(p, FASES.gotas),
    tinta: tramo(p, FASES.tinta),
    fondoPapel: 1 - tramo(p, FASES.fondo),
    torreOpacidad: 1 - 0.72 * tramo(p, FASES.torre),
    h1: tramo(p, FASES.h1),
    bajada: tramo(p, FASES.bajada),
    deslizar: 1 - tramo(p, FASES.deslizar),
  };
}
