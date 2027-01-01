import { useLayoutEffect, useRef, useState } from 'react';
import '../../styles/historia-dico.css';

// El HTML de SEO conserva la portada y todas las secciones sin depender de WebGL.
export default function HistoriaDico() {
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
      if (window.location.hash) setEstado('omitida');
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
  if (estado === 'omitida') return null;
  function bajar() {
    continuar.current?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
    continuar.current?.querySelector('.pl-marca')?.focus({ preventScroll: true });
  }
  return (
    <section ref={seccion} className="pl-historia" tabIndex={-1} aria-label="Un día con Dico">
      {activa && (
        <button className="pl-historia-saltar" type="button" onClick={bloqueada ? () => setEstado('omitida') : bajar}>
          {bloqueada ? 'Saltar la historia' : 'Continuar a Dico ↓'}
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
    </section>
  );
}
