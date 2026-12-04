import { FAUSTO } from "./contenido";
import { Foto, GraficoBarras } from "./GspPartes";

export default function GspFausto({ evaluacion, ficha, prioridadFoto }) {
  const r = FAUSTO.resultado;
  const bpd = r.mensual.map((m) => ({ mes: m.mes, valor: m.bpd }));
  const mpc = r.mensual.map((m) => ({ mes: m.mes, valor: m.mpc }));

  return (
    <section id="fausto" className="cp-root gsp-fausto" aria-labelledby="fausto-h">
      <div className="gsp-fausto__portada">
        <div className="gsp-wrap gsp-fausto__portada-grid">
          <div className="gsp-fausto__presentacion">
            <h2 id="fausto-h" tabIndex={-1}>
              <span className="gsp-fausto__nombre" translate="no">
                <Foto nombre="fausto-fenix" />
                {FAUSTO.nombre}
              </span>
              {FAUSTO.titular}
            </h2>
            <p>{FAUSTO.bajada}</p>
            <div className="gsp-fausto__acciones">
              <a className="gsp-btn gsp-btn--verde" {...evaluacion}>Solicitar evaluación técnica</a>
              <a className="gsp-btn gsp-btn--linea" {...ficha}>Consultar ficha técnica</a>
            </div>
          </div>
          <Foto nombre="campo-cabezal" className="gsp-fausto__foto" prioridad={prioridadFoto} />
        </div>
      </div>

      <div className="gsp-resultado" id="resultado">
        <div className="gsp-wrap">
          <div className="gsp-resultado__resumen">
            <div>
              <h3>{r.titulo}</h3>
              <p>{r.lugar} · {r.acumulado.meses} meses de registro</p>
            </div>
            <ul className="gsp-destacados">
              {r.destacados.map((d) => (
                <li key={d.unidad}>
                  <p className="gsp-cifra">{d.valor} <span>{d.unidad}</span></p>
                  <p>{d.texto}</p>
                </li>
              ))}
            </ul>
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
