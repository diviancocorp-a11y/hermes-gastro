import { useEffect, useRef, useState } from "react";
import { FAUSTO } from "./contenido";
import { Foto, GraficoBarras } from "./GspPartes";

import "./gsp-fausto-aprobado.css";

const MOVIMIENTO_REDUCIDO = "(prefers-reduced-motion: reduce)";

function usePulsoFenix(marcaRef, quieto) {
  useEffect(() => {
    if (quieto || !window.IntersectionObserver) return;

    const marca = marcaRef.current;
    const reducir = window.matchMedia(MOVIMIENTO_REDUCIDO);
    const clasePulso = "gsp-fausto__marca--pulso";
    let visible = false;
    let reloj;

    function quitarPulso() {
      marca.classList.remove(clasePulso);
    }

    function detener() {
      window.clearTimeout(reloj);
      quitarPulso();
    }

    function actualizar() {
      detener();
      if (!visible || document.hidden || reducir.matches) return;

      marca.classList.add(clasePulso);
      reloj = window.setTimeout(actualizar, 4000 + Math.random() * 3500);
    }

    const observador = new IntersectionObserver(([entrada]) => {
      visible = entrada.intersectionRatio >= 0.35;
      actualizar();
    }, { rootMargin: "-72px 0px 0px", threshold: 0.35 });

    observador.observe(marca);
    marca.addEventListener("animationend", quitarPulso);
    document.addEventListener("visibilitychange", actualizar);
    reducir.addEventListener("change", actualizar);

    return () => {
      detener();
      observador.disconnect();
      marca.removeEventListener("animationend", quitarPulso);
      document.removeEventListener("visibilitychange", actualizar);
      reducir.removeEventListener("change", actualizar);
    };
  }, [marcaRef, quieto]);
}

function CifrasCaso({ destacados, quieto }) {
  const cifrasRef = useRef(null);
  const visto = useRef(false);
  const [progreso, setProgreso] = useState(1);

  useEffect(() => {
    if (visto.current || !window.IntersectionObserver) return;

    const reducir = window.matchMedia(MOVIMIENTO_REDUCIDO);
    let cuadro = 0;

    function terminar() {
      if (!cuadro) return;
      window.cancelAnimationFrame(cuadro);
      cuadro = 0;
      setProgreso(1);
    }

    function respetarMovimiento() {
      if (document.hidden || reducir.matches) terminar();
    }

    const observador = new IntersectionObserver(([entrada]) => {
      if (entrada.intersectionRatio < 0.5) return;

      visto.current = true;
      observador.disconnect();
      if (quieto || reducir.matches || document.hidden) return;

      const inicio = performance.now();
      function avanzar(ahora) {
        const fraccion = Math.min((ahora - inicio) / 1500, 1);
        setProgreso(1 - (1 - fraccion) ** 3);
        cuadro = fraccion < 1 ? window.requestAnimationFrame(avanzar) : 0;
      }

      setProgreso(0);
      cuadro = window.requestAnimationFrame(avanzar);
    }, { rootMargin: "-72px 0px 0px", threshold: 0.5 });

    observador.observe(cifrasRef.current);
    reducir.addEventListener("change", respetarMovimiento);
    document.addEventListener("visibilitychange", respetarMovimiento);

    return () => {
      terminar();
      observador.disconnect();
      reducir.removeEventListener("change", respetarMovimiento);
      document.removeEventListener("visibilitychange", respetarMovimiento);
    };
  }, [quieto]);

  return (
    <ul className="gsp-destacados" ref={cifrasRef}>
      {destacados.map((d) => (
        <li key={d.unidad}>
          <p className="gsp-cifra">
            <span className="gsp-cifra__lectura">{d.valor} {d.unidad}</span>
            <b aria-hidden="true">+{Math.round(Number(d.valor) * (quieto ? 1 : progreso))} <span>{d.unidad}</span></b>
          </p>
          <p>{d.texto}</p>
        </li>
      ))}
    </ul>
  );
}

export default function GspFausto({ evaluacion, ficha, prioridadFoto, quieto = false }) {
  const marcaRef = useRef(null);
  usePulsoFenix(marcaRef, quieto);
  const r = FAUSTO.resultado;
  const bpd = r.mensual.map((m) => ({ mes: m.mes, valor: m.bpd }));
  const mpc = r.mensual.map((m) => ({ mes: m.mes, valor: m.mpc }));

  return (
    <section id="fausto" className="cp-root gsp-fausto" aria-labelledby="fausto-h">
      <div className="gsp-fausto__portada">
        <div className="gsp-wrap gsp-fausto__portada-grid">
          <div className="gsp-fausto__panel">
            <h2 id="fausto-h" ref={marcaRef} className="gsp-fausto__marca" tabIndex={-1} translate="no">
              <Foto nombre="fausto-fenix" alt="" />
              {FAUSTO.nombre}
            </h2>
            <Foto nombre="campo-cabezal" className="gsp-fausto__foto" prioridad={prioridadFoto} />
          </div>
          <div className="gsp-fausto__presentacion">
            <h3>{FAUSTO.titular}</h3>
            <p>{FAUSTO.bajada}</p>
            <div className="gsp-fausto__acciones">
              <a className="gsp-btn gsp-btn--verde" {...evaluacion}>Solicitar evaluación técnica</a>
              <a className="gsp-btn gsp-btn--linea" {...ficha}>Consultar ficha técnica</a>
            </div>
          </div>
        </div>
      </div>

      <div className="gsp-resultado" id="resultado">
        <div className="gsp-wrap">
          <div className="gsp-resultado__resumen">
            <div>
              <h3>{r.titulo}</h3>
              <p>{r.lugar} · {r.acumulado.meses} meses de registro</p>
            </div>
            <CifrasCaso destacados={r.destacados} quieto={quieto} />
          </div>
          <p className="gsp-nota">Resultados de un caso documentado. El desempeño depende de las condiciones de cada pozo.</p>

          <details className="gsp-detalles">
            <summary>Ver producción mensual del caso</summary>
            <p className="gsp-acumulado">
              Acumulado en el período: <strong>{r.acumulado.petroleo}</strong> de petróleo y <strong>{r.acumulado.gas}</strong> de gas.
            </p>
            <div className="gsp-graficos">
              <GraficoBarras id="gsp-g-bpd" titulo="Producción de petróleo por mes" unidad="BPD" datos={bpd} apagados={2} />
              <GraficoBarras id="gsp-g-mpc" titulo="Producción de gas por mes" unidad="MPCD" datos={mpc} apagados={2} />
            </div>
            <p className="gsp-nota">Los meses 1 y 2 corresponden al período anterior a la instalación.</p>
            <table>
              <caption>Producción mensual del pozo</caption>
              <thead>
                <tr><th scope="col">Mes</th><th scope="col">Petróleo (BPD)</th><th scope="col">Gas (MPCD)</th></tr>
              </thead>
              <tbody>
                {r.mensual.map((m) => (
                  <tr key={m.mes}><th scope="row">{m.mes}</th><td>{m.bpd}</td><td>{m.mpc}</td></tr>
                ))}
              </tbody>
            </table>
          </details>
        </div>
      </div>
    </section>
  );
}
