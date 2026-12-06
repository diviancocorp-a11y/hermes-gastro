// src/catalog-pro/plantillas/gsp/GspHeroPozo.jsx
// La intro cubre el viewport y se retira sobre la portada estática al terminar.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { EMPRESA } from "./contenido";
import videoEscritorio from "./assets/hero-pozo-16x9.mp4";
import videoMovil from "./assets/hero-pozo-9x16.mp4";
import posterEscritorio from "./assets/hero-pozo-poster-16x9.webp";
import posterMovil from "./assets/hero-pozo-poster-9x16.webp";
import finalEscritorio from "./assets/hero-pozo-final-16x9.webp";
import finalMovil from "./assets/hero-pozo-final-9x16.webp";

import logoPrincipal from "./assets/gsp-logo-principal.svg";
import puertas from "./assets/gsp-puertas.webp";
import volante from "./assets/gsp-volante.webp";
import fx from "./assets/gsp-intro-fx.mp3";

// Video de la escena. Forma: { src, srcMovil, poster, posterMovil, final, finalMovil } | null.
// poster = primer cuadro; final = ultimo cuadro (torre de noche), el estado final sin video.
// Fotorrealista (Gemini + Kling en fal); el movil es un recorte del mismo 16:9. Ver LEEME.md.
export const VIDEO_HERO = {
  src: videoEscritorio,
  srcMovil: videoMovil,
  poster: posterEscritorio,
  posterMovil,
  final: finalEscritorio,
  finalMovil,
};

// El crudo alcanza la lente alrededor de 4,25 s y la cubre antes del corte a negro.
// Respaldo del fin de la animación si el navegador no emite animationend.
const LIMITE_REVELADO_MS = 450;
// Si el video no arranca en este tiempo (red lenta), se pasa al estado final.
const ESPERA_ARRANQUE_MS = 5000;
// Plazo desde el montaje, incluso si el video llega a reproducirse y se congela.
const LIMITE_INTRO_MS = 16000;
export const CLAVE_INTRO_VISTA = "gsp-intro-vista";

function marcarIntroVista() {
  try { window.sessionStorage.setItem(CLAVE_INTRO_VISTA, "1"); } catch { /* Safari privado */ }
}

// Torre de perforacion terrestre generica (viewBox 200 x 400, suelo en y=380). Solo respaldo sin video.
const SUELO = 380;
const PISO = 340; // mesa de perforacion
const CORONA = 60;
const xi = (y) => 72 + (20 * (PISO - y)) / (PISO - CORONA); // pata izquierda del mastil
const NIVELES = [340, 300, 262, 226, 192, 160, 130, 102, 78, 60];

function celosia() {
  const d = [];
  NIVELES.forEach((y, i) => {
    d.push(`M${xi(y)} ${y} L${200 - xi(y)} ${y}`);
    const s = NIVELES[i + 1];
    if (s) d.push(`M${xi(y)} ${y} L${200 - xi(s)} ${s}`, `M${200 - xi(y)} ${y} L${xi(s)} ${s}`);
  });
  // subestructura reticulada bajo la mesa
  const xs = [52, 76, 100, 124, 148];
  xs.forEach((x) => d.push(`M${x} ${PISO} L${x} ${SUELO}`));
  xs.slice(0, -1).forEach((x, i) => d.push(`M${x} ${PISO} L${xs[i + 1]} ${SUELO}`, `M${xs[i + 1]} ${PISO} L${x} ${SUELO}`));
  return d.join(" ");
}

const CELOSIA = celosia();
// trazos fuertes: patas, mesa, plataforma del enganchador, corona y suelo
const FUERTE = [
  `M${xi(PISO)} ${PISO} L${xi(CORONA)} ${CORONA}`, `M${200 - xi(PISO)} ${PISO} L${200 - xi(CORONA)} ${CORONA}`,
  `M46 ${PISO} L154 ${PISO}`, `M52 ${PISO} L52 ${SUELO}`, `M148 ${PISO} L148 ${SUELO}`,
  "M74 153 L126 153", "M86 48 L114 48 L114 60 L86 60 Z", `M8 ${SUELO} L192 ${SUELO}`,
].join(" ");
const FINO = [
  "M74 153 L74 142 M126 153 L126 142 M74 142 L126 142", // baranda del enganchador
  "M92 340 L92 333 L108 333 L108 340", // mesa rotaria
  "M91 60 L96 226 M109 60 L104 226 M95 60 L98 226 M105 60 L102 226", // cables al aparejo
  "M94 226 L106 226 L106 242 L94 242 Z M100 242 L100 258", // bloque viajero y gancho
  "M148 338 L192 376 M148 346 L186 380 M161 349 L159 356 M174 361 L171 366 M188 372 L182 377", // rampa V-door
  "M18 380 L18 352 L52 352 L52 380 M14 352 L56 352 M26 380 L26 364 L36 364 L36 380 M41 358 L47 358 L47 364 L41 364 Z", // caseta
].join(" ");

// Escena SVG inline, quieta: torre tenue sobre la tinta. Solo se usa si VIDEO_HERO es null.
function EscenaSvg() {
  return (
    <svg className="gsp-pozo__svg" viewBox="0 0 200 400" preserveAspectRatio="xMidYMax meet" focusable="false">
      <g className="gsp-pozo__torre">
        <path d={CELOSIA} />
        <path className="gsp-pozo__fuerte" d={FUERTE} />
        <path className="gsp-pozo__fino" d={FINO} />
      </g>
    </svg>
  );
}

const esMovil = () => typeof window.matchMedia === "function" && window.matchMedia("(max-width: 700px)").matches;

export default function GspHeroPozo({ enIntro, finalizarIntro, tituloRef }) {
  const [videoEnCurso, setVideoEnCurso] = useState(false);
  const [activada, setActivada] = useState(false);
  const fxRef = useRef(null);
  const valvulaRef = useRef(null);
  const [revelando, setRevelando] = useState(false);
  // Una misma variante para video, póster y cuadro final durante todo el montaje.
  const [movil] = useState(esMovil);
  const videoRef = useRef(null);
  const capaIntroRef = useRef(null);
  const saltarRef = useRef(null);
  const enfocarTituloRef = useRef(false);

  const aFinal = useCallback(() => {
    if ([saltarRef.current, valvulaRef.current].includes(document.activeElement)) {
      enfocarTituloRef.current = true;
    }
    finalizarIntro();
  }, [finalizarIntro]);

  useLayoutEffect(() => {
    if (enIntro) {
      if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: "instant" });
      if (document.activeElement?.matches('.skip-to-content[href="#main-content"]')) {
        saltarRef.current?.focus({ preventScroll: true });
      }
      return;
    }
    if (!enfocarTituloRef.current) return;
    enfocarTituloRef.current = false;
    tituloRef?.current?.focus({ preventScroll: true });
  }, [enIntro, tituloRef]);

  useEffect(() => {
    if (!enIntro) return undefined;
    const movimiento = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (movimiento?.matches) {
      queueMicrotask(aFinal);
      return undefined;
    }

    marcarIntroVista();
    if (!activada) {
      const cambiar = (e) => { if (e.matches) aFinal(); };
      movimiento?.addEventListener?.("change", cambiar);
      return () => { movimiento?.removeEventListener?.("change", cambiar); };
    }
    const video = videoRef.current;
    const espera = setTimeout(aFinal, ESPERA_ARRANQUE_MS);
    const limite = setTimeout(aFinal, LIMITE_INTRO_MS);
    const alReproducir = () => { clearTimeout(espera); setVideoEnCurso(true); };
    const alCambiarMovimiento = (e) => { if (e.matches) aFinal(); };

    video.addEventListener("playing", alReproducir, { once: true });
    if (movimiento?.addEventListener) movimiento.addEventListener("change", alCambiarMovimiento);
    else movimiento?.addListener?.(alCambiarMovimiento);


    return () => {
      clearTimeout(espera);
      clearTimeout(limite);
      video.removeEventListener("playing", alReproducir);
      if (movimiento?.removeEventListener) movimiento.removeEventListener("change", alCambiarMovimiento);
      else movimiento?.removeListener?.(alCambiarMovimiento);
    };
  }, [enIntro, activada, aFinal]);

  useEffect(() => {
    if (!enIntro || !revelando) return undefined;
    const capa = capaIntroRef.current;
    const alTerminar = (e) => { if (e.target === capa) aFinal(); };
    capa.addEventListener("animationend", alTerminar);
    const limite = setTimeout(aFinal, LIMITE_REVELADO_MS);
    return () => {
      capa.removeEventListener("animationend", alTerminar);
      clearTimeout(limite);
    };
  }, [enIntro, revelando, aFinal]);

  const revelar = useCallback(() => {
    videoRef.current?.pause();
    setRevelando(true);
  }, []);

  const abrirCompuertas = () => {
    if (activada) return;
    enfocarTituloRef.current = true;
    setActivada(true);
    try {
      videoRef.current.play()?.catch(aFinal);
      fxRef.current?.play()?.catch(() => {});
    } catch { aFinal(); }
  };

  const saltar = () => {
    enfocarTituloRef.current = true;
    aFinal();
  };

  // Elegir el src directamente evita errores de <source media> que React propaga al video.
  const poster = movil ? VIDEO_HERO?.posterMovil : VIDEO_HERO?.poster;
  const fuenteVideo = movil ? VIDEO_HERO?.srcMovil : VIDEO_HERO?.src;
  const imagenFinal = movil ? VIDEO_HERO?.finalMovil : VIDEO_HERO?.final;

  const clases = [
    "cp-root", "gsp-hero", "gsp-hero--pozo",
    enIntro ? "gsp-hero--intro" : "gsp-hero--listo",
    VIDEO_HERO ? "gsp-hero--video" : "",
    !enIntro && revelando ? "gsp-hero--revelado" : "",
  ].filter(Boolean).join(" ");

  return (
    <section className={clases} aria-labelledby="gsp-h1">
      <div className="gsp-hero__escenario">
        {/* Primero en el orden de tabulacion; se ve abajo a la derecha, fuera del texto. */}
        {enIntro && (
          <button type="button" className="gsp-btn gsp-btn--tinta gsp-saltar-intro" ref={saltarRef} onClick={saltar}>Saltar intro</button>
        )}
        {enIntro && !revelando && (
          <button
            type="button"
            ref={valvulaRef}
            className={activada ? "gsp-valvula gsp-valvula--girando" : "gsp-valvula"}
            aria-disabled={activada}
            onClick={abrirCompuertas}
          >
            <img src={volante} alt="" />
            <span>Abrir compuertas</span>
          </button>
        )}
        <div className="gsp-pozo" aria-hidden="true">
          {VIDEO_HERO ? (
            <>
              {/* El cuadro se carga detrás del video y ya está montado cuando éste sale. */}
              <img className="gsp-pozo__medio" src={imagenFinal} alt="" fetchPriority="high" />
            </>
          ) : (
            <div className="gsp-pozo__escena">
              <EscenaSvg />
            </div>
          )}
        </div>
        {enIntro && (
          <div
            className={revelando ? "gsp-intro gsp-intro--revelando" : "gsp-intro"}
            aria-hidden="true"
            ref={capaIntroRef}
          >
            <video
              ref={videoRef} className="gsp-pozo__medio" muted playsInline preload="auto" poster={poster}
              src={fuenteVideo} onEnded={revelar} onError={aFinal}
            />
            <audio ref={fxRef} src={fx} preload="auto" />
            {!revelando && (
              <div className={`gsp-compuerta${videoEnCurso ? " gsp-compuerta--abierta" : ""}${activada ? " gsp-compuerta--activada" : ""}`} style={{ "--g-puertas": `url(${puertas})` }}>
                <span className="gsp-compuerta__hoja" />
                <span className="gsp-compuerta__hoja" />
                <div className="gsp-compuerta__placa"><img src={logoPrincipal} alt="" /></div>
                <span className="gsp-compuerta__medidor" />
                <span className="gsp-compuerta__medidor gsp-compuerta__medidor--menor" />
                <span className="gsp-compuerta__vapor" />
              </div>
            )}
          </div>
        )}
        <div className="gsp-wrap gsp-hero__grid">
          <div className="gsp-hero__texto">
            <h1 id="gsp-h1" ref={tituloRef} tabIndex={enIntro ? undefined : -1}>{EMPRESA.experiencia}</h1>
            <p className="gsp-hero__bajada">{EMPRESA.bajada}</p>
            <div className="gsp-hero__acciones" inert={enIntro}>
              <a className="gsp-btn gsp-btn--vivo" href="#servicios">Ver servicios</a>
              <a className="gsp-btn gsp-btn--blanco" href="#contacto">Contactar</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
