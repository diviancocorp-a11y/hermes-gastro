import { useEffect, useId, useRef, useState } from 'react';
import poster from './poster-estudio.webp';
import './escultura.css';

export default function Escultura3D() {
  const [estado, cambiarEstado] = useState('reposo');
  const zona = useRef(null);
  const canvas = useRef(null);
  const instrucciones = useId();

  useEffect(() => {
    let vigente = true;
    let sesion;
    let observador;
    function fallo(error) {
      if (!vigente) return;
      sesion?.liberar();
      if (import.meta.env.DEV && error) console.warn('Visor de Libertad y Paz:', error);
      cambiarEstado('error');
    }
    async function iniciar() {
      observador?.disconnect();
      cambiarEstado('cargando');
      try {
        const { montarEscena } = await import('./escena');
        if (!vigente) return;
        sesion = montarEscena(canvas.current, () => {
          if (vigente) cambiarEstado('listo');
        }, fallo);
      } catch (error) { fallo(error); }
    }
    if (typeof IntersectionObserver === 'function') {
      observador = new IntersectionObserver((entradas) => {
        if (vigente && entradas.some(entrada => entrada.isIntersecting)) iniciar();
      }, { threshold: 0.03 });
      observador.observe(zona.current);
    } else {
      iniciar();
    }
    return () => {
      vigente = false;
      observador?.disconnect();
      sesion?.liberar();
    };
  }, []);

  return (
    <div className="cdm-estudio" data-estado={estado} ref={zona}>
      <div className="cdm-estudio__espacio">
        {estado !== 'listo' && <img className="cdm-estudio__poster" src={poster} alt="Vista frontal nocturna de Libertad y Paz. Un mapamundi ilumina la cabeza suspendida sobre el cuerpo de bronce." width="530" height="710" loading="lazy" />}
        <canvas ref={canvas} tabIndex={estado === 'listo' ? 0 : -1}
          aria-hidden={estado !== 'listo'} aria-label="Libertad y Paz, escultura en tres dimensiones" aria-describedby={instrucciones} />
      </div>
      <p id={instrucciones} className="cdm-estudio__lector">
        Gira la escultura arrastrando horizontalmente o usa las flechas del teclado. Con + y − puedes acercar y alejar. Inicio restablece el encuadre.
      </p>
      {estado === 'error' && <span role="status" className="cdm-estudio__lector">Se muestra la vista frontal de la escultura.</span>}
    </div>
  );
}
