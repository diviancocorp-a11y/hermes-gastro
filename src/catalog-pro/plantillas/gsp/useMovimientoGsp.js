// src/catalog-pro/plantillas/gsp/useMovimientoGsp.js
// Entradas coreografiadas de la plantilla gsp (titulos, fotos, graficos de Fausto).
//
// Sin dependencias: IntersectionObserver + atributos que lee gsp-movimiento.css.
// Fail-safe: el estado oculto existe SOLO bajo [data-movimiento="on"] [data-entrada="pendiente"].
// Todo nodo que el hook no marco se ve normal, y al desarmar se quitan todos los atributos.
import { useEffect } from "react";

// Lista fija: selector -> tipo de entrada. El contacto queda afuera (ya tiene su apertura).
export const OBJETIVOS = [
  { selector: ".gsp-equipo .gsp-h2, .gsp-servicios .gsp-h2, .gsp-fausto__marca", tipo: "titulo" },
  { selector: ".gsp-equipo__foto, .gsp-retrato, .gsp-fausto__foto, .gsp-catalogo__imagen", tipo: "persiana" },
  { selector: "figure.gsp-grafico", tipo: "grafico" },
];

const CONSULTA_MENOS_MOVIMIENTO = "(prefers-reduced-motion: reduce)";

function menosMovimiento() {
  try {
    return Boolean(window.matchMedia(CONSULTA_MENOS_MOVIMIENTO).matches);
  } catch {
    return false;
  }
}

// Un grafico dentro de <details> cerrado mide 0: cuenta como "debajo del pliegue".
function estaDebajoDelPliegue(el) {
  if (el.closest("details:not([open])")) return true;
  return el.getBoundingClientRect().top > window.innerHeight;
}

/**
 * @param raizRef  ref de la raiz de la plantilla
 * @param opciones { quieto, enIntro, clave } - clave: lo que reconstruye la pagina (slug abierto)
 */
export default function useMovimientoGsp(raizRef, { quieto = false, enIntro = false, clave = null } = {}) {
  useEffect(() => {
    const raiz = raizRef.current;
    if (!raiz || quieto || enIntro) return undefined;
    if (typeof window === "undefined" || typeof window.IntersectionObserver !== "function") return undefined;

    let mql = null;
    try {
      mql = window.matchMedia(CONSULTA_MENOS_MOVIMIENTO);
    } catch {
      mql = null;
    }
    if (menosMovimiento()) return undefined;

    const marcados = new Set();
    // Quien se observa -> los objetivos que dispara. El IntersectionObserver mide el objetivo
    // ya recortado por su propio clip-path: uno oculto con inset(100%) no cruza nunca. Por eso
    // titulos y fotos se observan por su contenedor, que no se recorta; el grafico se observa solo.
    const disparos = new Map();
    const observer = new IntersectionObserver(
      (entradas) => {
        entradas.forEach((entrada) => {
          if (!entrada.isIntersecting) return;
          (disparos.get(entrada.target) || []).forEach((el) => el.setAttribute("data-entrada", "visto"));
          disparos.delete(entrada.target);
          observer.unobserve(entrada.target);
        });
      },
      { threshold: 0, rootMargin: "0px 0px -8% 0px" },
    );

    const desarmar = () => {
      observer.disconnect();
      marcados.forEach((el) => {
        el.removeAttribute("data-entrada");
        el.removeAttribute("data-entrada-tipo");
      });
      marcados.clear();
      disparos.clear();
      raiz.removeAttribute("data-movimiento");
    };

    raiz.setAttribute("data-movimiento", "on");
    OBJETIVOS.forEach(({ selector, tipo }) => {
      raiz.querySelectorAll(selector).forEach((el) => {
        if (!estaDebajoDelPliegue(el)) return;
        el.setAttribute("data-entrada", "pendiente");
        el.setAttribute("data-entrada-tipo", tipo);
        marcados.add(el);
        const vigia = tipo === "grafico" ? el : el.parentElement || el;
        if (!disparos.has(vigia)) disparos.set(vigia, []);
        disparos.get(vigia).push(el);
        observer.observe(vigia);
      });
    });

    const alCambiar = (e) => {
      if (e.matches) desarmar();
    };
    if (mql && mql.addEventListener) mql.addEventListener("change", alCambiar);

    // Fail-safe de foco: salto de ancla, skip-link o h2 con tabIndex=-1 no pueden dejar nada oculto.
    const alEnfocar = (e) => {
      const el = e.target && e.target.closest ? e.target.closest('[data-entrada="pendiente"]') : null;
      if (el) el.setAttribute("data-entrada", "visto");
    };
    raiz.addEventListener("focusin", alEnfocar);

    return () => {
      if (mql && mql.removeEventListener) mql.removeEventListener("change", alCambiar);
      raiz.removeEventListener("focusin", alEnfocar);
      desarmar();
    };
  }, [raizRef, quieto, enIntro, clave]);
}
