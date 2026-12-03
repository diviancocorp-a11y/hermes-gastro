// src/catalog-pro/plantillas/gsp/GspFausto.jsx
// Seccion grande de la Fausto Valve (el diferencial). Todo el texto sale de FAUSTO.
import { FAUSTO } from "./contenido";
import { Foto, GraficoBarras } from "./GspPartes";

function Lista({ items, className = "gsp-lista" }) {
  return <ul className={className}>{items.map((t) => <li key={t}>{t}</li>)}</ul>;
}

export default function GspFausto() {
  const r = FAUSTO.resultado;
  const bpd = r.mensual.map((m) => ({ mes: m.mes, valor: m.bpd }));
  const mpc = r.mensual.map((m) => ({ mes: m.mes, valor: m.mpc }));
  return (
    <section id="fausto" className="gsp-fausto" aria-labelledby="fausto-h">
      <div className="gsp-banda gsp-banda--tinta gsp-fausto__intro">
        <div className="gsp-wrap gsp-fausto__introgrid">
          <div className="gsp-fausto__marca">
            <Foto nombre="fausto-fenix" className="gsp-fausto__fenix" />
          </div>
          <div>
            <h2 id="fausto-h" className="gsp-h2 gsp-h2--grande" translate="no">{FAUSTO.nombre}</h2>
            <p className="gsp-lema">{FAUSTO.lema}</p>
            <p className="gsp-fausto__propia">{FAUSTO.tecnologiaPropia}</p>
            <p className="gsp-lead">{FAUSTO.queEs}</p>
          </div>
        </div>
      </div>

      <div className="gsp-banda gsp-banda--papel">
        <div className="gsp-wrap">
          <div className="gsp-fausto__visual">
            <figure className="gsp-fig gsp-fig--herramienta">
              <Foto nombre="fausto-herramienta" />
            </figure>
            <figure className="gsp-fig gsp-fig--render">
              <Foto nombre="fausto-render" />
            </figure>
            <figure className="gsp-fig gsp-fig--pozo">
              <Foto nombre="fausto-pozo" />
            </figure>
          </div>

          <h3 className="gsp-h3">Cómo funciona</h3>
          <div className="gsp-funciona">
            <ol className="gsp-pasos">
              {FAUSTO.comoFunciona.map((p) => (
                <li key={p.titulo}>
                  <h4>{p.titulo}</h4>
                  <p>{p.texto}</p>
                </li>
              ))}
            </ol>
            <div className="gsp-esquemas">
              <figure className="gsp-esquema">
                <Foto nombre="fausto-carta-barton" />
                <figcaption>Disco de Barton: registro de las presiones de apertura y de cierre.</figcaption>
              </figure>
              <figure className="gsp-esquema">
                <Foto nombre="fausto-curva" />
                <figcaption>Curva de presión del ciclo del pozo.</figcaption>
              </figure>
            </div>
          </div>
        </div>
      </div>

      <div className="gsp-banda gsp-banda--suave">
        <div className="gsp-wrap gsp-dos">
          <div>
            <h3 className="gsp-h3">Ventajas</h3>
            <Lista items={FAUSTO.ventajas} />
          </div>
          <div>
            <h3 className="gsp-h3">Beneficios</h3>
            <Lista items={FAUSTO.beneficios} />
          </div>
        </div>
      </div>

      <div className="gsp-banda gsp-banda--tinta gsp-resultado" id="resultado">
        <div className="gsp-wrap">
          <h3 className="gsp-h2">{r.titulo}</h3>
          <p className="gsp-resultado__lugar">{r.lugar}</p>
          <ul className="gsp-destacados">
            {r.destacados.map((d) => (
              <li key={d.unidad}>
                <p className="gsp-cifra"><span className="gsp-cifra__valor">{d.valor}</span> <span className="gsp-cifra__unidad">{d.unidad}</span></p>
                <p className="gsp-cifra__texto">{d.texto}</p>
              </li>
            ))}
          </ul>
          <p className="gsp-acumulado">
            Acumulado en {r.acumulado.meses} meses: <strong>{r.acumulado.petroleo}</strong> de petróleo y <strong>{r.acumulado.gas}</strong> de gas.
          </p>
          <div className="gsp-graficos">
            <GraficoBarras id="gsp-g-bpd" titulo="Producción de petróleo por mes" unidad="BPD" datos={bpd} apagados={2} />
            <GraficoBarras id="gsp-g-mpc" titulo="Producción de gas por mes" unidad="MPCD" datos={mpc} apagados={2} />
          </div>
          <p className="gsp-nota">Los meses 1 y 2 corresponden al período anterior a la instalación.</p>
          <details className="gsp-detalles">
            <summary>Ver los datos en tabla</summary>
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

      <div className="gsp-banda gsp-banda--papel">
        <div className="gsp-wrap gsp-dos">
          <div>
            <h3 className="gsp-h3">Pozos candidatos</h3>
            <Lista items={FAUSTO.candidatos} />
          </div>
          <div>
            <h3 className="gsp-h3">Requisitos de prueba</h3>
            <Lista items={FAUSTO.requisitos} />
          </div>
        </div>
      </div>

      <div className="gsp-banda gsp-banda--suave">
        <div className="gsp-wrap">
          <h3 className="gsp-h3">Despliegue</h3>
          <ol className="gsp-etapas">
            {FAUSTO.despliegue.map((e) => <li key={e}>{e}</li>)}
          </ol>
        </div>
      </div>

      <div className="gsp-banda gsp-banda--verde">
        <div className="gsp-wrap">
          <h3 className="gsp-h2">{FAUSTO.seguimiento.titulo}</h3>
          <ul className="gsp-seguimiento">
            {FAUSTO.seguimiento.pasos.map((p) => (
              <li key={p.titulo}>
                <h4>{p.titulo}</h4>
                <p>{p.texto}</p>
              </li>
            ))}
          </ul>
          <p className="gsp-lead gsp-seguimiento__campo">{FAUSTO.seguimiento.campo}</p>
        </div>
      </div>
    </section>
  );
}
