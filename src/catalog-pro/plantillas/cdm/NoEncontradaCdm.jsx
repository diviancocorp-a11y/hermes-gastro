import { useEffect, useRef } from 'react';
import { applyTenantHead } from '../../../lib/tenantHead';
import { cabezaCdm, LOGO_CDM } from './identidad';
import './cdm-streaming.css';

/** 404 de CDM. El enlace recarga la portada, que vuelve a poner su propio head. */
export default function NoEncontradaCdm() {
  const root = useRef(null);
  useEffect(() => {
    applyTenantHead({
      ...cabezaCdm(getComputedStyle(root.current).getPropertyValue('--cdm-streaming-violet').trim()),
      slogan: 'Página no encontrada',
    });
  }, []);

  return (
    <div className="cp-root cdm-streaming cdm-streaming--perdida" ref={root}>
      <header className="cdm-streaming__header">
        <a href="/" className="cdm-streaming__home" aria-label="CDM, inicio"><img src={LOGO_CDM} alt="CDM TV" width="938" height="349" /></a>
      </header>
      <section className="cdm-streaming__perdida" aria-labelledby="cdm-perdida-titulo">
        <h1 id="cdm-perdida-titulo">Aquí no<br />hay señal.</h1>
        <p>Esta página no existe o cambió de lugar. El tema sigue en la portada.</p>
        <a className="cdm-streaming__boton" href="/">Volver a la portada <span aria-hidden="true">↗</span></a>
      </section>
    </div>
  );
}
