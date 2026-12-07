// src/catalog-pro/plantillas/gsp/GspPozo.jsx
// "Bajar la pagina es bajar por el pozo": tres piezas decorativas que mueve el scroll del usuario,
// no un temporizador. Nada se oculta esperando entrar en pantalla.
//   1. La tuberia: columna absoluta pegada al borde derecho, de #equipo al footer. Scrollea con la
//      pagina, asi que no necesita JS para moverse.
//   2. Los estratos: una banda por limite entre secciones, en el padding de las secciones.
//   3. La sonda: fija al 45% del viewport; como la tuberia se mueve y ella no, parece que baja.
// Todo aria-hidden, sin foco ni clics. Las medidas (top/alto de la tuberia, bandas) salen del DOM real.
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import "./gsp-pozo.css";
import { prefiereMenosMovimiento } from "../usePausarAnimaciones";

// Orden real de la pagina. `id` es el de la seccion en el DOM.
const ESTACIONES = [
  { id: "equipo", nombre: "EQUIPO" },
  { id: "servicios", nombre: "SERVICIOS" },
  { id: "fausto", nombre: "FAUSTO" },
  { id: "contacto", nombre: "CONTACTO" },
];

const LINEA_SONDA = "-45% 0px -55% 0px"; // el IntersectionObserver mira solo la linea del 45%
const DESVANECER_MS = 900;
const MOVIMIENTO_REDUCIDO = "(prefers-reduced-motion: reduce)";
const ALTO_BANDA = { angosta: 40, ancha: 72 };
const ALTO_MINIMO_BANDA = 16;

const pad = (n) => String(n).padStart(2, "0");
const px = (valor) => Number.parseFloat(valor) || 0;

// Color de un borde de seccion: su background-color, o el extremo de su degradado (la portada del
// equipo es un linear-gradient, que no deja background-color). Sin CSS cargado devuelve null.
function colorDeBorde(el, lado) {
  const cs = window.getComputedStyle(el);
  const liso = cs.backgroundColor;
  if (liso && liso !== "transparent" && !/^rgba\(.*,\s*0\)$/.test(liso)) return liso;
  const tramos = (cs.backgroundImage || "").match(/rgba?\([^)]*\)/g);
  if (!tramos?.length) return null;
  return lado === "fin" ? tramos[tramos.length - 1] : tramos[0];
}

// Lo que hay en un borde de seccion: el espacio libre (borde + padding del elemento y de los hijos
// pegados a ese borde: el pie arranca con una franja que lleva su propio borde y padding) y el color
// que de verdad se ve ahi (el del elemento mas profundo de esa cadena que tenga fondo).
function bordeDeSeccion(el, lado) {
  const arriba = lado === "arriba";
  let libre = 0;
  let color = null;
  let actual = el;
  for (let nivel = 0; nivel < 3 && actual; nivel += 1) {
    const cs = window.getComputedStyle(actual);
    libre += px(arriba ? cs.borderTopWidth : cs.borderBottomWidth) + px(arriba ? cs.paddingTop : cs.paddingBottom);
    color = colorDeBorde(actual, arriba ? "inicio" : "fin") ?? color;
    const hijo = arriba ? actual.firstElementChild : actual.lastElementChild;
    if (!hijo) break;
    const rEl = el.getBoundingClientRect();
    const rHijo = hijo.getBoundingClientRect();
    const hueco = arriba ? rHijo.top - rEl.top : rEl.bottom - rHijo.bottom;
    if (Math.abs(hueco - libre) > 1) break;
    actual = hijo;
  }
  return { libre, color };
}

// Linea ondulada de estrato, suavizada con curvas cuadraticas, cerrada hacia abajo. Determinista.
function trazoDeCapa(w, h, base, amp, fase) {
  const n = Math.max(4, Math.round(w / 120));
  const paso = w / n;
  const pts = Array.from({ length: n + 1 }, (_, k) => [
    k * paso,
    base + amp * Math.sin(k * 1.7 + fase) + amp * 0.5 * Math.sin(k * 3.1 + fase * 2),
  ]);
  let d = `M0 ${pts[0][1].toFixed(1)}`;
  for (let k = 1; k < n; k += 1) {
    const [x, y] = pts[k];
    const [x2, y2] = pts[k + 1];
    d += `Q${x.toFixed(1)} ${y.toFixed(1)} ${((x + x2) / 2).toFixed(1)} ${((y + y2) / 2).toFixed(1)}`;
  }
  return `${d}L${w} ${pts[n][1].toFixed(1)}L${w} ${h}L0 ${h}Z`;
}

const CAPAS = [
  { clase: "gsp-regpozo__capa gsp-regpozo__capa--borde", base: 0.2, amp: 0.07 },
  { clase: "gsp-regpozo__capa gsp-regpozo__capa--acero", base: 0.4, amp: 0.08 },
  { clase: "gsp-regpozo__capa gsp-regpozo__capa--claro", base: 0.6, amp: 0.07, rayada: true },
];

function Banda({ banda, indice, ancho, idPatron }) {
  const { top, h, arriba, abajo } = banda;
  // Las curvas dependen solo de (ancho, alto de banda, indice): mientras el contacto anima su alto
  // la banda cambia de `top` y se mueve por transform, sin recalcular los trazos.
  const trazos = useMemo(() => {
    const fase = indice * 2.3 + 0.7;
    return {
      capas: CAPAS.map((c, i) => trazoDeCapa(ancho, h, h * c.base, h * c.amp, fase + i * 1.9)),
      final: trazoDeCapa(ancho, h, h * 0.8, h * 0.07, fase + 5.7),
    };
  }, [ancho, h, indice]);
  return (
    <g transform={`translate(0 ${top})`}>
      <rect width={ancho} height={h} fill={arriba ?? undefined} className={arriba ? undefined : "gsp-regpozo__fondo-arriba"} />
      {CAPAS.map((c, i) => (
        <g key={c.clase}>
          <path d={trazos.capas[i]} className={c.clase} />
          {c.rayada && <path d={trazos.capas[i]} fill={`url(#${idPatron})`} />}
        </g>
      ))}
      <path d={trazos.final} fill={abajo ?? undefined} className={abajo ? undefined : "gsp-regpozo__fondo-abajo"} />
    </g>
  );
}

function Pozo({ quieto }) {
  const envoltura = useRef(null);
  const tuberia = useRef(null);
  const ultimaMedida = useRef("");
  const idPatron = `gsp-regpozo-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const [estado, setEstado] = useState({ id: null, ultimo: 0 });
  const [reducido, setReducido] = useState(prefiereMenosMovimiento);
  const [medida, setMedida] = useState({ ancho: 0, alto: 0, bandas: [] });

  // Tuberia y bandas: se miden del DOM real y se recalculan si la raiz cambia de tamano (las fotos que
  // cargan y la apertura del contacto cambian alturas). Un solo medir por cuadro. Todas las lecturas
  // van antes de las escrituras para no forzar layout sincrono. Nada anima el layout.
  useLayoutEffect(() => {
    const el = envoltura.current;
    const raiz = el?.closest(".plantilla-gsp");
    if (!el || !raiz) return undefined;

    const medir = () => {
      const tubo = tuberia.current;
      if (!tubo) return;
      // Lecturas.
      const r0 = raiz.getBoundingClientRect();
      const y = (nodo) => nodo.getBoundingClientRect().top - r0.top;
      const secciones = ESTACIONES.map(({ id }) => raiz.querySelector(`#${id}`));
      const pie = raiz.querySelector(".gsp-footer");
      let tramo = null;
      let bandas = [];
      if (!secciones.some((s) => !s) && pie) {
        const arriba = y(secciones[0]);
        tramo = { top: arriba, alto: Math.max(0, y(pie) - arriba) };
        // 1024 y no 1440: es el punto donde el padding de las secciones da para la banda de 72 px;
        // el 1440 del CSS es solo el ancho del gutter de la tuberia.
        const objetivo = window.innerWidth >= 1024 ? ALTO_BANDA.ancha : ALTO_BANDA.angosta;
        const limites = [...secciones.slice(1), pie];
        bandas = limites.map((abajo, i) => {
          const sup = bordeDeSeccion(secciones[i], "abajo");
          const inf = bordeDeSeccion(abajo, "arriba");
          const h = Math.floor(Math.min(objetivo, 2 * Math.min(sup.libre, inf.libre)));
          if (h < ALTO_MINIMO_BANDA) return null;
          return { top: Math.round(y(abajo) - h / 2), h, arriba: sup.color, abajo: inf.color };
        });
      }
      const nueva = { ancho: Math.round(r0.width), alto: Math.round(r0.height), bandas, tubo: tramo };
      const firma = JSON.stringify(nueva);
      if (firma === ultimaMedida.current) return;
      ultimaMedida.current = firma;
      // Escrituras.
      tubo.style.setProperty("--gsp-regpozo-top", `${(tramo?.top ?? 0).toFixed(1)}px`);
      tubo.style.setProperty("--gsp-regpozo-alto", `${(tramo?.alto ?? 0).toFixed(1)}px`);
      setMedida({ ancho: nueva.ancho, alto: nueva.alto, bandas });
    };

    let cuadro = 0;
    const programar = () => {
      if (cuadro) return;
      cuadro = window.requestAnimationFrame(() => { cuadro = 0; medir(); });
    };
    medir();
    let ro = null;
    if (typeof ResizeObserver === "function") {
      ro = new ResizeObserver(programar);
      ro.observe(raiz);
    } else {
      window.addEventListener("resize", programar);
    }
    return () => {
      window.cancelAnimationFrame(cuadro);
      if (ro) ro.disconnect();
      else window.removeEventListener("resize", programar);
    };
  }, []);

  // Estacion actual: la seccion que cruza la linea del 45% del viewport.
  useEffect(() => {
    if (typeof IntersectionObserver !== "function") return undefined;
    const raiz = envoltura.current?.closest(".plantilla-gsp") ?? document;
    const activas = new Set();
    const io = new IntersectionObserver((entradas) => {
      for (const e of entradas) {
        if (e.isIntersecting) activas.add(e.target.id);
        else activas.delete(e.target.id);
      }
      const id = ESTACIONES.find((s) => activas.has(s.id))?.id ?? null;
      setEstado((previo) => (previo.id === id ? previo : { id, ultimo: id ?? previo.ultimo }));
    }, { rootMargin: LINEA_SONDA });
    ESTACIONES.forEach(({ id }) => {
      const seccion = raiz.querySelector(`#${id}`);
      if (seccion) io.observe(seccion);
    });
    return () => io.disconnect();
  }, []);

  // Etiqueta en pantallas angostas: aparece mientras se scrollea y se va 900 ms despues de parar.
  // Solo alterna una clase; no renderiza React ni lee layout.
  useEffect(() => {
    const el = envoltura.current;
    if (!el) return undefined;
    let temporizador = 0;
    const alScroll = () => {
      el.classList.add("gsp-regpozo--moviendo");
      window.clearTimeout(temporizador);
      temporizador = window.setTimeout(() => el.classList.remove("gsp-regpozo--moviendo"), DESVANECER_MS);
    };
    window.addEventListener("scroll", alScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", alScroll);
      window.clearTimeout(temporizador);
    };
  }, []);

  // prefers-reduced-motion puede cambiar con la pagina abierta.
  useEffect(() => {
    let mq = null;
    try { mq = typeof window.matchMedia === "function" ? window.matchMedia(MOVIMIENTO_REDUCIDO) : null; } catch { mq = null; }
    if (!mq) return undefined;
    const alCambiar = (e) => setReducido(Boolean(e?.matches ?? mq.matches));
    if (mq.addEventListener) mq.addEventListener("change", alCambiar);
    else mq.addListener?.(alCambiar);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", alCambiar);
      else mq.removeListener?.(alCambiar);
    };
  }, []);

  const sinMovimiento = quieto || reducido;
  const indice = Math.max(0, ESTACIONES.findIndex((s) => s.id === estado.ultimo));
  const estacion = ESTACIONES[indice];
  const numero = indice + 1;

  return (
    <div ref={envoltura} className="gsp-regpozo" aria-hidden="true" data-quieto={sinMovimiento ? "true" : "false"}>
      <svg
        className="gsp-regpozo__bandas" width={medida.ancho} height={medida.alto}
        viewBox={`0 0 ${medida.ancho} ${medida.alto}`} preserveAspectRatio="none" focusable="false"
      >
        <defs>
          <pattern id={idPatron} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="1" height="6" className="gsp-regpozo__rayado" />
          </pattern>
        </defs>
        {medida.bandas.map((b, i) => b && <Banda key={i} banda={b} indice={i} ancho={medida.ancho} idPatron={idPatron} />)}
      </svg>
      <div ref={tuberia} className="gsp-regpozo__tuberia">
        <span className="gsp-regpozo__eje" />
      </div>
      <div className="gsp-regpozo__sonda" data-visible={estado.id ? "true" : "false"}>
        <span className="gsp-regpozo__cuerpo"><span className="gsp-regpozo__luz" /></span>
        <span className="gsp-regpozo__etiqueta">{`${pad(numero)} · ${estacion.nombre}`}</span>
      </div>
    </div>
  );
}

// Durante la intro del hero no existe nada: el documento esta fijo y el header oculto.
export default function GspPozo({ enIntro = false, quieto = false }) {
  if (enIntro) return null;
  return <Pozo quieto={quieto} />;
}
