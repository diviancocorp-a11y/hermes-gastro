import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import ConsultaDico from './ConsultaDico';
import '../../styles/guia-scroll.css';

export default function GuiaScroll({ cuadro, onDiagnostico }) {
  const boton = useRef(null);
  const [visible, setVisible] = useState(!cuadro);
  const [panel, setPanel] = useState('cerrado');
  const abierta = panel === 'abierto';
  const devolverFoco = useRef(false);
  const cerrar = useCallback(() => {
    devolverFoco.current = true;
    setPanel('cerrado');
  }, []);
  const minimizar = useCallback(() => {
    devolverFoco.current = true;
    setPanel('minimizado');
  }, []);

  useLayoutEffect(() => {
    if (!abierta && devolverFoco.current) {
      devolverFoco.current = false;
      boton.current?.focus({ preventScroll: true });
    }
  }, [abierta]);

  useLayoutEffect(() => {
    if (!cuadro) return undefined;
    const iframe = cuadro.current;
    const reducido = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let recorrido;
    let fotograma;
    let entrada = 1;
    const inicio = performance.now();
    // Una rueda rápida puede saltarse la salida entera en un solo evento.
    // Interpolar solo esa primera entrada, sin demorar el scroll del documento.
    if (visible && !reducido?.matches && window.scrollY > window.innerHeight * .12) {
      entrada = 0;
      function salir(ahora) {
        entrada = Math.min(1, Math.max(0, (ahora - inicio) / 320));
        mover();
        if (entrada < 1) fotograma = requestAnimationFrame(salir);
      }
      fotograma = requestAnimationFrame(salir);
    }
    function medir() {
      const monitor = iframe.contentDocument?.querySelector('.pantalla .dentro')?.getBoundingClientRect();
      recorrido = monitor && { x: monitor.right - monitor.width * .14, y: monitor.bottom - monitor.height * .16 };
      mover();
    }
    function mover() {
      const progreso = Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * .64)));
      const avance = reducido?.matches ? progreso : progreso * entrada;
      const mostrar = reducido?.matches ? progreso >= 1 : progreso > 0;
      setVisible(mostrar);
      if (!mostrar) setPanel('cerrado');
      const el = boton.current;
      if (!el) return;
      el.classList.toggle('pl-guia-en-viaje', avance < 1);
      if (!recorrido || avance >= 1) {
        el.style.removeProperty('transform');
        return;
      }
      const t = avance * avance * (3 - 2 * avance);
      const x = (recorrido.x - el.offsetLeft - el.offsetWidth / 2) * (1 - t);
      const y = (recorrido.y - el.offsetTop - el.offsetHeight / 2) * (1 - t) - 52 * Math.sin(Math.PI * avance);
      el.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + (.75 + .25 * t) + ')';
    }
    medir();
    window.addEventListener('scroll', mover, { passive: true });
    window.addEventListener('resize', medir);
    reducido?.addEventListener('change', mover);
    return () => {
      if (fotograma) cancelAnimationFrame(fotograma);
      window.removeEventListener('scroll', mover);
      window.removeEventListener('resize', medir);
      reducido?.removeEventListener('change', mover);
    };
  }, [cuadro, visible]);

  useLayoutEffect(() => {
    const mascota = document.querySelector('.pn-mascota');
    const el = boton.current;
    if (!el || !mascota || !window.IntersectionObserver) return undefined;
    const observador = new IntersectionObserver(([estado]) => {
      el.classList.toggle('pl-guia-en-preguntas', estado.intersectionRatio >= .5);
    }, { threshold: .5 });
    observador.observe(mascota);
    return () => observador.disconnect();
  }, [visible]);

  if (!visible) return null;
  return (
    <>
      <button type="button" ref={boton} className="pl-guia-scroll" aria-label="Consulta a Dico"
        aria-expanded={abierta} aria-controls={abierta ? 'consulta-dico' : undefined}
        hidden={abierta} onClick={() => setPanel('abierto')}>
        {!abierta && <span aria-hidden="true" className="pl-guia-personaje"><span className="pl-guia-quieto" /></span>}
        <span aria-hidden="true" className="pl-guia-saludo">¿Te ayudo?</span>
      </button>
      {panel !== 'cerrado' && (
        <ConsultaDico onClose={cerrar} onMinimize={minimizar} minimizada={!abierta}
          onDiagnostico={onDiagnostico} personaje={<span className="pl-guia-quieto" />} />
      )}
    </>
  );
}
