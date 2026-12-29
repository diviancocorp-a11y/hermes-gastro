import { useEffect, useRef } from 'react';
import { applyTenantHead } from '../../../lib/tenantHead';
import CabeceraCdm from './CabeceraCdm';
import { cabezaCdm } from './identidad';
import './cdm-streaming.css';

/** 404 de CDM. El enlace recarga la portada, que vuelve a poner su propio head. */
export default function NoEncontradaCdm() {
  const root = useRef(null);
  useEffect(() => {
    applyTenantHead({
      ...cabezaCdm(getComputedStyle(root.current).getPropertyValue('--cdm-streaming-ink').trim()),
      slogan: 'Página no encontrada',
    });
  }, []);

  return (
    <div className="cp-root cdm-streaming cdm-streaming--perdida" ref={root}>
      <CabeceraCdm />
      <section className="cdm-streaming__perdida" aria-labelledby="cdm-perdida-titulo">
        <h1 id="cdm-perdida-titulo">Aquí no<br />hay señal.</h1>
        <p className="cdm-streaming__entrada">Esta página no existe o cambió de lugar. El tema sigue en la portada.</p>
        <a className="cdm-streaming__boton" href="/">Volver a la portada</a>
      </section>
    </div>
  );
}
