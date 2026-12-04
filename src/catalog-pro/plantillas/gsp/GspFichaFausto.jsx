import { FAUSTO } from "./contenido";
import { Foto } from "./GspPartes";
const fichaPdf = new URL("./assets/fausto-valve-ficha-tecnica.pdf", import.meta.url).href;

function Lista({ items }) {
  return <ul className="gsp-ficha__lista">{items.map((t) => <li key={t}>{t}</li>)}</ul>;
}

export default function GspFichaFausto({ tituloRef, volver, evaluacion }) {
  return (
    <article className="cp-root gsp-ficha" aria-labelledby="gsp-h1">
      <div className="gsp-wrap gsp-ficha__wrap">
        <a className="gsp-volver" {...volver}>Volver a Fausto Valve</a>

        <div className="gsp-ficha__documento">
          <Foto nombre="logo-gsp" className="gsp-ficha__logo" />
          <header className="gsp-ficha__cabecera">
            <h1 id="gsp-h1" ref={tituloRef} tabIndex={-1} translate="no">{FAUSTO.nombre}</h1>
            <p>Ficha técnica de evaluación</p>
          </header>

          <div className="gsp-ficha__acciones">
            <a className="gsp-btn gsp-btn--verde" href={fichaPdf} download="fausto-valve-ficha-tecnica.pdf">Descargar PDF</a>
            <button className="gsp-btn gsp-btn--linea" type="button" onClick={() => window.print()}>Imprimir / Guardar PDF</button>
          </div>

          <div className="gsp-ficha__evaluacion">
            <Foto nombre="campo-maniobra" className="gsp-ficha__campo" />
            <section aria-labelledby="gsp-requisitos">
              <h2 id="gsp-requisitos">Requisitos de prueba</h2>
              <dl className="gsp-ficha__valores">
                {FAUSTO.requisitos.valores.map(({ etiqueta, valor }) => (
                  <div key={etiqueta}><dt>{etiqueta}</dt><dd>{valor}</dd></div>
                ))}
                <div><dt>Seguimiento</dt><dd>{FAUSTO.seguimiento.frecuencia}</dd></div>
              </dl>
              <h3>Verificación en campo</h3>
              <Lista items={FAUSTO.requisitos.campo} />
            </section>
          </div>

          <section className="gsp-ficha__seccion" aria-labelledby="gsp-funcionamiento">
            <h2 id="gsp-funcionamiento">Cómo funciona</h2>
            <p>{FAUSTO.queEs}</p>
            <ol className="gsp-ficha__pasos">
              {FAUSTO.comoFunciona.map(({ titulo, texto }) => (
                <li key={titulo}><h3>{titulo}</h3><p>{texto}</p></li>
              ))}
            </ol>
          </section>

          <section className="gsp-ficha__seccion gsp-ficha__esquemas" aria-labelledby="gsp-presion">
            <h2 id="gsp-presion">Registro del ciclo de presión</h2>
            <div className="gsp-ficha__columnas">
              <figure>
                <Foto nombre="fausto-carta-barton" />
                <figcaption>Disco de Barton: registro de las presiones de apertura y de cierre.</figcaption>
              </figure>
              <figure>
                <Foto nombre="fausto-curva" />
                <figcaption>Curva de presión del ciclo del pozo.</figcaption>
              </figure>
            </div>
          </section>

          <div className="gsp-ficha__seccion gsp-ficha__columnas">
            <section aria-labelledby="gsp-candidatos">
              <h2 id="gsp-candidatos">Pozos candidatos</h2>
              <Lista items={FAUSTO.candidatos} />
            </section>
            <section aria-labelledby="gsp-caracteristicas">
              <h2 id="gsp-caracteristicas">Características</h2>
              <Lista items={FAUSTO.ventajas} />
            </section>
          </div>

          <section className="gsp-ficha__seccion" aria-labelledby="gsp-despliegue">
            <h2 id="gsp-despliegue">Despliegue</h2>
            <ol className="gsp-ficha__etapas">
              {FAUSTO.despliegue.map((etapa) => <li key={etapa}>{etapa}</li>)}
            </ol>
          </section>

          <section className="gsp-ficha__seccion" aria-labelledby="gsp-seguimiento">
            <h2 id="gsp-seguimiento">{FAUSTO.seguimiento.titulo}</h2>
            <ul className="gsp-ficha__pasos">
              {FAUSTO.seguimiento.pasos.map(({ titulo, texto }) => (
                <li key={titulo}><h3>{titulo}</h3><p>{texto}</p></li>
              ))}
            </ul>
            <p>{FAUSTO.seguimiento.campo}</p>
          </section>
        </div>

        <a className="gsp-btn gsp-btn--verde gsp-ficha__evaluar" {...evaluacion}>Solicitar evaluación técnica</a>
      </div>
    </article>
  );
}
