import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import DicoPhysical from '../dico/DicoPhysical';
import ConsultaDico from './ConsultaDico';
import '../../styles/guia-scroll.css';

// El lienzo de la computadora ya está vacío al llegar al lema. Usamos su
// mismo rig con las piezas locales, sin cargar de nuevo el recorrido 3D.
async function personaje(escena) {
  const piezas = {};
  await Promise.all(['coin', 'cierra', 'abre', 'bota', 'puno'].map(async nombre => {
    const imagen = new Image();
    imagen.src = escena.DATOS.SRC[nombre];
    await imagen.decode();
    piezas[nombre] = imagen;
  }));
  return escena.dico2d(piezas);
}

function DicoDeLaHistoria({ cuadro }) {
  const lienzo = useRef(null);
  const [alternativo, setAlternativo] = useState(!cuadro);
  useLayoutEffect(() => {
    if (!cuadro) return undefined;
    const canvas = lienzo.current;
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)');
    let cancelado = false;
    let reloj;
    personaje(cuadro.current.contentWindow).then(dico => {
      if (cancelado) return;
      const ctx = canvas.getContext('2d');
      function dibujar() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        dico.dibuja(ctx, 144, 212, 0.19);
      }
      for (let i = 0; i < 55; i++) dico.paso(.02, 0);
      dibujar();
      let tiempo = 0;
      reloj = setInterval(() => {
        if (document.hidden || reducido.matches) return;
        tiempo += .05;
        dico.pose(tiempo > .45 && tiempo < 2 ? 'saluda' : null);
        dico.paso(.05, 0);
        dibujar();
      }, 50);
    }).catch(() => { if (!cancelado) setAlternativo(true); });
    return () => { cancelado = true; clearInterval(reloj); };
  }, [cuadro]);
  return alternativo ? <DicoPhysical pose="idle" /> : <canvas ref={lienzo} width="288" height="224" />;
}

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
        {!abierta && <span aria-hidden="true" className="pl-guia-personaje"><DicoDeLaHistoria cuadro={cuadro} /></span>}
        <span aria-hidden="true" className="pl-guia-saludo">¿Te ayudo?</span>
      </button>
      {panel !== 'cerrado' && (
        <ConsultaDico onClose={cerrar} onMinimize={minimizar} minimizada={!abierta}
          onDiagnostico={onDiagnostico} personaje={<DicoDeLaHistoria cuadro={cuadro} />} />
      )}
    </>
  );
}
