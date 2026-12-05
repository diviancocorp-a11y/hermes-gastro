import { useSyncExternalStore } from "react";
import CatalogMusicToggle from "../../CatalogMusicToggle";
import { prefiereMenosMovimiento } from "../usePausarAnimaciones";

function observarMovimiento(alCambiar) {
  const consulta = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  consulta?.addEventListener("change", alCambiar);
  return () => consulta?.removeEventListener("change", alCambiar);
}

export default function GspPreferencias({ musica, quieto, alternarAnimaciones }) {
  const reducido = useSyncExternalStore(observarMovimiento, prefiereMenosMovimiento, () => false);
  const pausadas = quieto || reducido;
  const aviso = reducido ? "Animaciones reducidas por el sistema" : pausadas ? "Reanudar animaciones" : "Pausar animaciones";

  return (
    <div className="cp-root gsp-preferencias" role="group" aria-label="Controles de reproducción">
      {musica && <CatalogMusicToggle className="gsp-preferencias__musica" />}
      <button
        type="button"
        className="gsp-preferencias__pausa"
        aria-label={reducido ? aviso : "Pausar animaciones"}
        aria-pressed={pausadas}
        aria-disabled={reducido}
        title={aviso}
        onClick={reducido ? undefined : alternarAnimaciones}
      >
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {pausadas ? <path d="m9 5 11 7-11 7z" /> : <path d="M9 5v14m6-14v14" />}
        </svg>
      </button>
    </div>
  );
}
