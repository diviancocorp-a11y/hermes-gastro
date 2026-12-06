import { useEffect, useId, useRef, useState } from 'react';
import frontal from '../assets/escultura-frontal.png';
import poster from './poster-estudio.webp';
import './escultura.css';

const ACCIONES = [
  ['izquierda', 'Girar a la izquierda', '←'],
  ['derecha', 'Girar a la derecha', '→'],
  ['alejar', 'Alejar la vista', '−'],
  ['acercar', 'Acercar la vista', '+'],
  ['inicio', 'Vista inicial', 'Vista inicial'],
];

export default function Escultura3D() {
  const [estado, cambiarEstado] = useState('reposo');
  const [activo, activar] = useState(false);
  const canvas = useRef(null), sesion = useRef(null), botonInicio = useRef(null);
  const instrucciones = useId();
  useEffect(() => {
    if (!activo) return;
    let vigente = true;
    function fallo(error) {
      if (!vigente) return;
      if (import.meta.env.DEV && error) console.warn('Visor de Libertad y Paz:', error);
      cambiarEstado('error');
      activar(false);
    }
    import('./escena').then(({ montarEscena }) => {
      if (!vigente) return;
      sesion.current = montarEscena(canvas.current, fallo);
      cambiarEstado('listo');
      canvas.current?.focus({ preventScroll: true });
    }).catch(fallo);
    return () => {
      vigente = false;
      sesion.current?.liberar();
      sesion.current = null;
    };
  }, [activo]);
  function abrir() {
    cambiarEstado('cargando');
    activar(true);
  }
  function cerrar() {
    activar(false);
    cambiarEstado('reposo');
    requestAnimationFrame(() => botonInicio.current?.focus({ preventScroll:true }));
  }
  return (
    <div className="cdm-estudio">
      <div className="cdm-estudio__espacio">
        {estado !== 'listo' && (estado === 'error'
          ? <img className="cdm-estudio__poster" src={frontal} alt="Vista frontal de la propuesta escultórica Libertad y Paz" loading="lazy" />
          : <img className="cdm-estudio__poster cdm-estudio__poster--modelo" src={poster} alt="Vista frontal de la interpretación tridimensional de Libertad y Paz" loading="lazy" />)}
        {activo && <canvas ref={canvas} tabIndex="0" aria-label="Modelo tridimensional de Libertad y Paz" aria-describedby={instrucciones} />}
        {!activo && <button className="cdm-estudio__abrir" ref={botonInicio} type="button" onClick={abrir}>
          {estado === 'error' ? 'Reintentar el visor 3D' : 'Explorar en 3D'} <span aria-hidden="true">↗</span>
        </button>}
        {estado === 'cargando' && <span className="cdm-estudio__espera" role="status">Preparando la vista 3D…</span>}
      </div>
      {estado === 'listo' && <div className="cdm-estudio__herramientas">
        <p id={instrucciones}>Arrastra o usa las flechas para girar. Usa + y − para acercar o alejar.</p>
        <div role="group" aria-label="Controles del modelo">
          {ACCIONES.map(([id, etiqueta, texto]) => <button type="button" key={id}
            aria-label={etiqueta} title={etiqueta} onClick={() => sesion.current?.mover(id)}>{texto}</button>)}
          <button type="button" onClick={cerrar}>Cerrar 3D</button>
        </div>
      </div>}
      {estado === 'error' && <p className="cdm-estudio__error" role="status">El visor 3D no está disponible en este momento. Puedes seguir explorando las fotografías de la obra.</p>}
    </div>
  );
}
