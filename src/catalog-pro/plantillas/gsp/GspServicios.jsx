import { useEffect, useRef, useState } from "react";
import { SERVICIOS } from "./contenido";
import { Foto } from "./GspPartes";

const ETIQUETAS = ["Cabillas", "Sensores", "Separador", "Bomba BCP", "Gas lift"];

export default function GspServicios({ quieto, enlaceDetalle }) {
  const [actual, setActual] = useState(0);
  const [enPantalla, setEnPantalla] = useState(false);
  const [documentoVisible, setDocumentoVisible] = useState(() => !document.hidden);
  const [pausado, setPausado] = useState(false);
  const [enFoco, setEnFoco] = useState(false);
  const seccion = useRef(null);
  const pestañas = useRef([]);
  const activo = !quieto && !pausado && !enFoco && enPantalla && documentoVisible;
  const servicio = SERVICIOS[actual];

  useEffect(() => {
    if (!window.IntersectionObserver) return undefined;
    const observer = new IntersectionObserver(([entry]) => setEnPantalla(entry.isIntersecting), { threshold: 0.22 });
    observer.observe(seccion.current);
    const alCambiarVisibilidad = () => setDocumentoVisible(!document.hidden);
    document.addEventListener("visibilitychange", alCambiarVisibilidad);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", alCambiarVisibilidad);
    };
  }, []);

  const alTeclado = (event) => {
    const destinos = {
      ArrowLeft: (actual + SERVICIOS.length - 1) % SERVICIOS.length,
      ArrowRight: (actual + 1) % SERVICIOS.length,
      Home: 0,
      End: SERVICIOS.length - 1,
    };
    const destino = destinos[event.key];
    if (destino === undefined) return;
    event.preventDefault();
    setActual(destino);
    pestañas.current[destino]?.focus();
  };

  return (
    <section id="servicios" className="cp-root gsp-servicios" ref={seccion} aria-labelledby="servicios-h">
      <div className="gsp-wrap">
        <header className="gsp-catalogo__encabezado">
          <div>
            <p className="gsp-editorial__etiqueta">Qué hacemos</p>
            <h2 id="servicios-h" tabIndex={-1} className="gsp-h2">Catálogo de servicios</h2>
          </div>
          <p className="gsp-catalogo__posicion" aria-hidden="true">{actual + 1} / {SERVICIOS.length}</p>
        </header>
        <div className="gsp-catalogo__carrusel" onFocus={() => setEnFoco(true)}
          onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setEnFoco(false); }}
        >
          <div className="gsp-catalogo__tabs" role="tablist" aria-label="Servicios" onKeyDown={alTeclado}>
            {SERVICIOS.map((item, indice) => (
              <button
                key={item.slug}
                id={`gsp-tab-${indice}`}
                ref={(button) => { pestañas.current[indice] = button; }}
                role="tab"
                type="button"
                aria-label={item.titulo}
                aria-controls="gsp-servicio-activo"
                aria-selected={indice === actual}
                tabIndex={indice === actual ? 0 : -1}
                onClick={() => setActual(indice)}
              >
                {indice === actual && (
                  <span
                    className="gsp-catalogo__progreso"
                    aria-hidden="true"
                    data-corriendo={activo}
                    onAnimationEnd={() => { if (activo) setActual((i) => (i + 1) % SERVICIOS.length); }}
                  />
                )}
                {ETIQUETAS[indice]}
              </button>
            ))}
          </div>
          <div role="tabpanel" id="gsp-servicio-activo" aria-labelledby={`gsp-tab-${actual}`} className="gsp-catalogo__panel">
            <div key={servicio.slug} className="gsp-catalogo__contenido">
              <div className="gsp-catalogo__texto">
                <h3><a {...enlaceDetalle(servicio.slug)}>{servicio.titulo}</a></h3>
                <p>{servicio.resumen}</p>
                <a className="gsp-catalogo__consulta" {...enlaceDetalle(servicio.slug)}>Ver ficha técnica</a>
              </div>
              <a className="gsp-catalogo__imagen" {...enlaceDetalle(servicio.slug)} aria-label={`Ver ficha técnica de ${servicio.titulo}`}>
                <Foto nombre={servicio.imagen} />
              </a>
            </div>
          </div>
        </div>
        {!quieto && (
          <button type="button" className="gsp-catalogo__pausa" onClick={() => setPausado((previo) => !previo)}>
            {pausado ? "Reanudar recorrido" : "Pausar recorrido"}
          </button>
        )}
      </div>
    </section>
  );
}
