import { useEffect, useId, useRef, useState } from "react";
import CatalogMusicToggle from "../../CatalogMusicToggle";
import Icon from "../../Icon";

export default function GspPreferencias({ musica, quieto, alternarAnimaciones }) {
  const [abierto, setAbierto] = useState(false);
  const panelId = useId();
  const raiz = useRef(null);
  const boton = useRef(null);

  useEffect(() => {
    if (!abierto) return undefined;
    const cerrarSiFuera = (e) => {
      if (!raiz.current?.contains(e.target)) setAbierto(false);
    };
    document.addEventListener("pointerdown", cerrarSiFuera);
    document.addEventListener("focusin", cerrarSiFuera);
    return () => {
      document.removeEventListener("pointerdown", cerrarSiFuera);
      document.removeEventListener("focusin", cerrarSiFuera);
    };
  }, [abierto]);

  const alTecla = (e) => {
    if (!abierto || e.key !== "Escape") return;
    e.preventDefault();
    e.stopPropagation();
    setAbierto(false);
    boton.current?.focus({ preventScroll: true });
  };

  return (
    <div className="cp-root gsp-preferencias" ref={raiz} onKeyDown={alTecla}>
      <button
        ref={boton} type="button" className="gsp-preferencias__boton" aria-label="Preferencias" title="Preferencias"
        aria-expanded={abierto} aria-controls={panelId} onClick={() => setAbierto((actual) => !actual)}
      >
        <span aria-hidden="true"><Icon name={abierto ? "x" : "filter"} /></span>
      </button>
      <div id={panelId} className="gsp-preferencias__panel" role="group" aria-label="Preferencias" hidden={!abierto}>
        {musica && <CatalogMusicToggle className="gsp-preferencias__musica" />}
        <button
          type="button" className="gsp-preferencias__pausa" aria-pressed={quieto}
          onClick={alternarAnimaciones}
        >
          <span aria-hidden="true"><Icon name={quieto ? "check" : "circle"} size={16} /></span>
          Pausar animaciones
        </button>
        <span className="gsp-preferencias__reducido">Animaciones reducidas por el sistema</span>
      </div>
    </div>
  );
}
