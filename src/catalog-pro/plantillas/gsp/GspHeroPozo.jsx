// src/catalog-pro/plantillas/gsp/GspHeroPozo.jsx
// Hero de la portada: una torre de perforacion terrestre expulsa un chorro de petroleo que
// tine de negro el hero; recien ahi aparece el titulo. La animacion avanza con el SCROLL
// (no con un reloj): la seccion es alta y el escenario queda sticky. Un solo camino en JS
// (scroll pasivo + rAF) escribe --p en la raiz y el CSS mapea las fases con calc/clamp.
// Al volver hacia arriba se rebobina. Scroll nativo, sin preventDefault.
//
// El h1, la bajada y los CTAs estan en el DOM desde el primer render. Sin la intro
// (reduced-motion, ?servicio=, #ancla, volver del detalle, sin JS) el CSS base ya es el
// estado final: una pantalla, negro, torre tenue, texto visible.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { EMPRESA } from "./contenido";
import { ALTO_HEADER_PX, FASES, progresoDeScroll } from "./gspHeroFases";
import videoEscritorio from "./assets/hero-pozo-16x9.mp4";
import videoMovil from "./assets/hero-pozo-9x16.mp4";
import posterEscritorio from "./assets/hero-pozo-poster-16x9.webp";
import posterMovil from "./assets/hero-pozo-poster-9x16.webp";

// Video de la escena (reemplaza al SVG). Forma: { src, srcMovil, poster, posterMovil } | null.
// Se "scrubea" con el scroll: currentTime = p * duration. Fotorrealista (Gemini + Kling en
// fal); el movil es un recorte del mismo 16:9. Como se hizo y como codificarlo, en LEEME.md.
export const VIDEO_HERO = {
  src: videoEscritorio,
  srcMovil: videoMovil,
  poster: posterEscritorio,
  posterMovil,
};

// Torre de perforacion terrestre generica (viewBox 200 x 400, suelo en y=380).
const SUELO = 380;
const PISO = 340; // mesa de perforacion
const CORONA = 60;
const xi = (y) => 72 + (20 * (PISO - y)) / (PISO - CORONA); // pata izquierda del mastil
const NIVELES = [340, 300, 262, 226, 192, 160, 130, 102, 78, 60];
const PUNTO_JET = 46; // y de la boca del chorro (sobre el bloque corona)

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

const GOTAS = [4.5, 5, 3.5, 4, 3.5, 4];

// La tinta es un div redondo (lo compone la GPU) y va en GspHeroPozo; el SVG trae torre, chorro y gotas.
// Capa visual de la escena en SVG inline (sin imagenes ni librerias). Intercambiable por video.
function EscenaSvg() {
  return (
    <svg className="gsp-pozo__svg" viewBox="0 0 200 400" preserveAspectRatio="xMidYMax meet" focusable="false">
      <g className="gsp-pozo__chorro">
        <path d="M95 46 C96 -2 92 -52 97 -102 C99 -132 92 -152 100 -190 C108 -152 101 -132 103 -102 C108 -52 104 -2 105 46 Z" />
        <path d="M97 44 C80 -12 60 -62 40 -88 C62 -50 84 2 101 46 Z" />
        <path d="M103 44 C120 -12 140 -62 160 -88 C138 -50 116 2 99 46 Z" />
      </g>
      {GOTAS.map((r, i) => (
        <circle key={i} className="gsp-pozo__gota" cx="100" cy={PUNTO_JET - 4} r={r} />
      ))}
      <g className="gsp-pozo__torre">
        <path d={CELOSIA} />
        <path className="gsp-pozo__fuerte" d={FUERTE} />
        <path className="gsp-pozo__fino" d={FINO} />
      </g>
    </svg>
  );
}

const esMovil = () => typeof window.matchMedia === "function" && window.matchMedia("(max-width: 700px)").matches;

const headerPx = (el) => parseFloat(getComputedStyle(el).getPropertyValue("--g-header")) || ALTO_HEADER_PX;

export default function GspHeroPozo({ animar, tituloRef }) {
  const [permitido] = useState(Boolean(animar)); // la intro se decide al montar y no cambia
  const [cabe, setCabe] = useState(true); // el contenido entra en el escenario fijo
  const [textoVisible, setTextoVisible] = useState(false);
  const [videoFallo, setVideoFallo] = useState(false);
  const porScroll = permitido && cabe;
  const heroRef = useRef(null);
  const escenarioRef = useRef(null);
  const grillaRef = useRef(null);
  const objetivoRef = useRef(null);
  const videoRef = useRef(null);
  const pRef = useRef(permitido ? 0 : 1);
  const ultimoRef = useRef(-1);
  const aplicarRef = useRef(null);
  const conVideo = porScroll && Boolean(VIDEO_HERO) && !videoFallo;

  // Con alto chico (laptop baja, telefono apaisado) el contenido no entra en el escenario fijo:
  // se apaga el modo scroll y queda el estado final. Se reevalua en cada resize.
  useLayoutEffect(() => {
    if (!permitido) return undefined;
    const medir = () => {
      const el = heroRef.current;
      if (!el) return;
      const corto = typeof window.matchMedia === "function" && window.matchMedia("(max-height: 600px)").matches;
      let ok = !corto;
      const g = grillaRef.current;
      const esc = escenarioRef.current;
      if (ok && g && g.offsetHeight + 112 > window.innerHeight - headerPx(el)) ok = false;
      if (ok && esc && esc.scrollHeight > esc.clientHeight + 1) ok = false;
      setCabe(ok);
    };
    medir();
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, [permitido]);

  useEffect(() => {
    if (!porScroll) return undefined;
    const el = heroRef.current;
    let raf = 0;
    let programado = false;
    const aplicar = () => {
      programado = false;
      const r = el.getBoundingClientRect();
      const hdr = headerPx(el);
      const esc = escenarioRef.current;
      const p = progresoDeScroll(r.top, r.height, (esc && esc.offsetHeight) || window.innerHeight - hdr, hdr);
      if (Math.abs(p - ultimoRef.current) < 0.0005) return;
      ultimoRef.current = p;
      pRef.current = p;
      el.style.setProperty("--p", String(Math.round(p * 10000) / 10000));
      setTextoVisible(p >= FASES.bajada[0]);
      const v = videoRef.current;
      if (v && v.readyState >= 1 && v.duration) {
        const t = p * v.duration;
        if (Math.abs(t - v.currentTime) > 1 / 30) {
          if (v.seeking) objetivoRef.current = t; // se aplica en seeked
          else v.currentTime = t;
        }
      }
    };
    aplicarRef.current = aplicar;
    const pedir = () => { if (!programado) { programado = true; raf = requestAnimationFrame(aplicar); } };
    aplicar();
    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", pedir);
    return () => {
      window.removeEventListener("scroll", pedir);
      window.removeEventListener("resize", pedir);
      if (programado) cancelAnimationFrame(raf);
      aplicarRef.current = null;
    };
  }, [porScroll]);

  // Lleva el scroll al final de la seccion (p = 1).
  const irAlFinal = () => {
    const el = heroRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const hdr = headerPx(el);
    const esc = escenarioRef.current;
    const recorrido = r.height - ((esc && esc.offsetHeight) || window.innerHeight - hdr);
    try { window.scrollTo(0, window.scrollY + r.top - hdr + recorrido); } catch { /* jsdom */ }
  };

  const saltar = (e) => {
    e.preventDefault();
    irAlFinal();
  };

  // Un usuario de teclado nunca enfoca algo invisible: si el foco entra al contenido antes de que se vea, va al final.
  const alEnfocar = () => { if (porScroll && pRef.current < FASES.bajada[1]) irAlFinal(); };

  const alTerminarSeek = (e) => {
    const v = e.currentTarget;
    const t = objetivoRef.current;
    objetivoRef.current = null;
    if (t != null && Math.abs(t - v.currentTime) > 1 / 30) v.currentTime = t;
  };

  const alCargarVideo = (e) => {
    const v = e.currentTarget;
    // iOS: el primer play() habilita el scrub; se pausa de inmediato.
    try {
      const pr = v.play();
      if (pr && typeof pr.then === "function") pr.then(() => v.pause()).catch(() => {});
    } catch { /* sin play() */ }
    ultimoRef.current = -1;
    aplicarRef.current?.();
  };

  const clases = ["gsp-hero", "gsp-hero--pozo", porScroll ? "gsp-hero--scroll" : "gsp-hero--listo", conVideo ? "gsp-hero--video" : "", porScroll && textoVisible ? "gsp-hero--texto" : ""].filter(Boolean).join(" ");
  const poster = VIDEO_HERO ? (esMovil() ? VIDEO_HERO.posterMovil : VIDEO_HERO.poster) || VIDEO_HERO.poster : undefined;
  // La fuente se elige aca y no con <source media>: el navegador dispara `error` en el <source> que no
  // coincide con el media, React lo sube hasta el onError del <video> y en escritorio se perdia el video.
  const fuenteVideo = VIDEO_HERO ? (esMovil() ? VIDEO_HERO.srcMovil : VIDEO_HERO.src) || VIDEO_HERO.src : undefined;

  return (
    <section ref={heroRef} className={clases} aria-labelledby="gsp-h1">
      <div className="gsp-hero__escenario" ref={escenarioRef}>
        {porScroll && <a className="gsp-saltar-anim" href="#servicios" onClick={saltar}>Saltar animación</a>}
        {porScroll && !conVideo && <div className="gsp-hero__papel" aria-hidden="true" />}
        <div className="gsp-pozo" aria-hidden="true">
          {conVideo ? (
            <video
              ref={videoRef} className="gsp-pozo__video" muted playsInline preload="auto" poster={poster}
              src={fuenteVideo} onLoadedMetadata={alCargarVideo} onSeeked={alTerminarSeek} onError={() => setVideoFallo(true)}
            />
          ) : (
            <div className="gsp-pozo__escena">
              <div className="gsp-pozo__tinta" />
              <EscenaSvg />
            </div>
          )}
        </div>
        <div className="gsp-wrap gsp-hero__grid" ref={grillaRef} onFocus={alEnfocar}>
          <div className="gsp-hero__texto">
            <h1 id="gsp-h1" ref={tituloRef} tabIndex={-1}>{EMPRESA.experiencia}</h1>
            <p className="gsp-hero__bajada">{EMPRESA.bajada}</p>
            <div className="gsp-hero__acciones">
              <a className="gsp-btn gsp-btn--vivo" href="#fausto">Conocer Fausto Valve</a>
              <a className="gsp-btn gsp-btn--blanco" href="#contacto">Contactar</a>
            </div>
          </div>
        </div>
        {porScroll && <p className="gsp-deslizar" aria-hidden="true">Deslice</p>}
      </div>
    </section>
  );
}
