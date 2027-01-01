import { useLayoutEffect, useRef, useState } from 'react';
import GuiaScroll from './GuiaScroll';
import '../../styles/historia-dico.css';

// El HTML de SEO conserva la portada y todas las secciones sin depender de WebGL.
export default function HistoriaDico({ diagnosticoAbierto, onDiagnostico }) {
  const [estado, setEstado] = useState(() => {
    if (typeof window === 'undefined') return 'inicio';
    return window.location.hash || window.scrollY > 0 ? 'omitida' : 'cargando';
  });
  const seccion = useRef(null);
  const cuadro = useRef(null);
  const continuar = useRef(null);
  const bloqueada = estado === 'cargando' || estado === 'lista';
  const activa = estado !== 'omitida' && estado !== 'inicio';

  useLayoutEffect(() => {
    if (!activa) return undefined;
    const limite = setTimeout(() => setEstado('omitida'), 30000);
    function recibir(evento) {
      if (evento.origin !== window.location.origin || !cuadro.current
        || evento.source !== cuadro.current.contentWindow || evento.data?.tipo !== 'dico:historia') return;

      switch (evento.data.estado) {
        case 'lista':
          clearTimeout(limite);
          setEstado('lista');
          break;
        case 'fin':
          clearTimeout(limite);
          setEstado('fin');
          break;
        case 'reinicio':
          if (seccion.current.getBoundingClientRect().top < -1) {
            seccion.current.scrollIntoView({ behavior: 'instant' });
          }
          setEstado('lista');
          break;
        case 'saltar':
        case 'error':
          setEstado('omitida');
          break;
      }
    }
    function navegar() {
      // Tras el cierre, los enlaces internos deben conservar la altura de la historia.
      if (window.location.hash) setEstado(actual => actual === 'fin' ? actual : 'omitida');
    }
    window.addEventListener('message', recibir);
    window.addEventListener('hashchange', navegar);
    return () => {
      clearTimeout(limite);
      window.removeEventListener('message', recibir);
      window.removeEventListener('hashchange', navegar);
    };
  }, [activa]);

  useLayoutEffect(() => {
    if (estado === 'fin') {
      // Devolver las teclas de desplazamiento al documento sin adelantar la pagina.
      seccion.current.focus({ preventScroll: true });
      return undefined;
    }
    if (!bloqueada) return undefined;
    const portada = seccion.current.nextElementSibling;
    const inerte = portada?.hasAttribute('inert');
    continuar.current = portada;
    portada?.setAttribute('inert', '');
    document.documentElement.classList.add('historia-en-curso');
    return () => {
      document.documentElement.classList.remove('historia-en-curso');
      portada?.toggleAttribute('inert', inerte);
    };
  }, [bloqueada, estado]);

  useLayoutEffect(() => {
    if (estado !== 'omitida' || !continuar.current || window.location.hash) return;
    continuar.current.querySelector('.pl-marca')?.focus({ preventScroll: true });
  }, [estado]);

  // Al saltar se desmonta el iframe, incluido su contexto de audio y sus atajos.
  const guia = !diagnosticoAbierto && (estado === 'fin' || estado === 'omitida') && (
    <GuiaScroll cuadro={estado === 'fin' ? cuadro : null} onDiagnostico={onDiagnostico} />
  );
  if (estado === 'omitida') return guia;
  return (
    <>
    <section ref={seccion} className="pl-historia" tabIndex={-1} aria-label="Un día con Dico">
      {bloqueada && (
        <button className="pl-historia-saltar" type="button" onClick={() => setEstado('omitida')}>
          Saltar la historia
        </button>
      )}
      {activa && (
        <iframe
          ref={cuadro}
          title="Un día con Dico, recorrido interactivo"
          src="/brand/dico/historia/index.html"
          onError={() => setEstado('omitida')}
        />
      )}
      {estado === 'fin' && (
        <p className="pl-historia-seguir" role="status">
          Seguí bajando
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
            <path d="m5 9 7 7 7-7" />
          </svg>
        </p>
      )}
    </section>
    {guia}
    </>
  );
}
