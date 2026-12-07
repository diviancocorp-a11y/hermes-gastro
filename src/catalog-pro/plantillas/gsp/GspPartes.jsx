// src/catalog-pro/plantillas/gsp/GspPartes.jsx
// Piezas chicas compartidas de la plantilla gsp: imagen con medidas, y grafico
// de barras en SVG con su tabla equivalente.
import { IMAGENES } from "./imagenes";

/** Imagen del mapa con width/height, lazy salvo `prioridad`. */
export function Foto({ nombre, prioridad = false, className, alt }) {
  const im = IMAGENES[nombre];
  if (!im) return null;
  return (
    <img
      className={className}
      src={im.src}
      width={im.ancho}
      height={im.alto}
      alt={alt ?? im.alt}
      loading={prioridad ? "eager" : "lazy"}
      fetchPriority={prioridad ? "high" : undefined}
      decoding="async"
    />
  );
}

const ANCHO = 320;
const ALTO = 184;
const BASE = 138; // y de la base de las barras
const TOPE = 100; // alto maximo de una barra
const PASO = 38;

/** Barras simples: un valor por mes. Los meses sin dato util (antes de instalar) van apagados. */
export function GraficoBarras({ id, titulo, unidad, datos, apagados = 0 }) {
  const max = Math.max(...datos.map((d) => d.valor), 1);
  // Tendencia desde el primer mes con dato util (los apagados son previos a la instalacion); x con el indice real.
  const puntos = datos
    .map((d, i) => (i < apagados ? null : `${10 + i * PASO + 13},${BASE - Math.max(Math.round((d.valor / max) * TOPE), 3)}`))
    .filter(Boolean);
  const descripcion = `${titulo} en ${unidad}, por mes: ${datos.map((d) => `mes ${d.mes}, ${d.valor}`).join("; ")}.`;
  return (
    <figure className="gsp-grafico">
      <figcaption id={`${id}-t`} className="gsp-grafico__titulo">
        {titulo} <span>({unidad})</span>
      </figcaption>
      <svg
        viewBox={`0 0 ${ANCHO} ${ALTO}`}
        role="img"
        aria-labelledby={`${id}-t`}
        aria-describedby={`${id}-d`}
        className="gsp-grafico__svg"
      >
        <desc id={`${id}-d`}>{descripcion}</desc>
        {puntos.length >= 2 && (
          <polyline className="gsp-grafico__trazo" pathLength="1" fill="none" aria-hidden="true" points={puntos.join(" ")} />
        )}
        {datos.map((d, i) => {
          const h = Math.round((d.valor / max) * TOPE);
          const x = 10 + i * PASO;
          const apagado = i < apagados;
          return (
            <g key={d.mes}>
              <rect
                className={apagado ? "gsp-barra gsp-barra--off" : "gsp-barra"}
                x={x}
                y={BASE - Math.max(h, 3)}
                width="26"
                height={Math.max(h, 3)}
              />
              <text className="gsp-grafico__valor" x={x + 13} y={BASE - Math.max(h, 3) - 6} textAnchor="middle">
                {d.valor}
              </text>
              <text className="gsp-grafico__mes" x={x + 13} y={BASE + 18} textAnchor="middle">
                {d.mes}
              </text>
            </g>
          );
        })}
        <text className="gsp-grafico__eje" x={ANCHO / 2} y={ALTO - 4} textAnchor="middle">
          Mes
        </text>
      </svg>
    </figure>
  );
}
