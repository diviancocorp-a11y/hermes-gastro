import { useEffect, useRef, useState } from 'react';
import { applyTenantHead } from '../../../lib/tenantHead';
import ventanaDia from './assets/ventana-dia.webp';
import ventanaDiaM from './assets/ventana-dia-m.webp';
import ventanaTarde from './assets/ventana-tarde.webp';
import ventanaTardeM from './assets/ventana-tarde-m.webp';
import ventanaNoche from './assets/ventana-noche.webp';
import ventanaNocheM from './assets/ventana-noche-m.webp';
import mesa from './assets/mesa.webp';
import mesaM from './assets/mesa-m.webp';
import silla from './assets/silla.webp';
import sillaM from './assets/silla-m.webp';
import CabeceraCdm from './CabeceraCdm';
import { momentoCdm } from './horaCdm';
import { cabezaCdm, INSTAGRAM_CDM, LOGO_CDM } from './identidad';
import './cdm-streaming.css';
import DicoTenantBanner from '../../../components/dico/DicoTenantBanner';

const HEAD_SELECTORS = ['meta[name="description"]', 'meta[name="theme-color"]', 'link[rel="icon"]', 'link[rel="apple-touch-icon"]', 'link[rel="manifest"]'];

const VENTANAS = {
  dia: { src: ventanaDia, chica: ventanaDiaM, alt: 'El estudio por la mañana: barra negra curva con el logo de CDM TV, cuatro sillas y la playa en la ventana' },
  tarde: { src: ventanaTarde, chica: ventanaTardeM, alt: 'El estudio al atardecer, con el sol sobre el mar' },
  noche: { src: ventanaNoche, chica: ventanaNocheM, alt: 'El estudio de noche, iluminado, con la playa oscura en la ventana' },
};

// La jornada que se quiere cubrir: de 8 a. m. a 8 p. m. Solo las 10 tiene programa.
const HORAS = Array.from({ length: 12 }, (_, i) => i + 8);
const ESTELAR = 10;

const INTERESES = [
  ['Participar', 'Tienes una historia, una pregunta o ganas de sentarte a conversar. Cuéntanos de qué hablarías.'],
  ['Mi marca', 'Tu negocio puede ser parte del programa de una forma que la gente disfrute. Cuéntanos qué haces.'],
  ['Encuentros', 'Queremos salir del estudio y vernos en la isla. Cuéntanos dónde deberíamos poner la mesa.'],
];

const externo = { target: '_blank', rel: 'noopener noreferrer' };

export default function PlantillaCdm() {
  const root = useRef(null);
  const [momento, setMomento] = useState(momentoCdm);
  const [interes, setInteres] = useState(0);

  useEffect(() => {
    const titulo = document.title;
    const guardados = HEAD_SELECTORS.map((selector) => ({ selector, nodos: [...document.head.querySelectorAll(selector)].map((node) => node.cloneNode(true)) }));
    const color = getComputedStyle(root.current).getPropertyValue('--cdm-streaming-ink').trim();
    const tema = document.body.getAttribute('data-cp-theme');
    const listo = document.body.getAttribute('data-cp-theme-listo');
    let temaCache;
    try { temaCache = localStorage.getItem('cp_theme'); } catch { /* Sin almacenamiento local. */ }
    applyTenantHead(cabezaCdm(color));
    return () => {
      document.title = titulo;
      guardados.forEach(({ selector, nodos }) => {
        document.head.querySelectorAll(selector).forEach((node) => node.remove());
        nodos.forEach((node) => document.head.appendChild(node));
      });
      for (const [atributo, valor] of [['data-cp-theme', tema], ['data-cp-theme-listo', listo]]) {
        if (valor === null) document.body.removeAttribute(atributo);
        else document.body.setAttribute(atributo, valor);
      }
      try {
        if (temaCache == null) localStorage.removeItem('cp_theme');
        else localStorage.setItem('cp_theme', temaCache);
      } catch { /* Sin almacenamiento local. */ }
    };
  }, []);

  // La plantilla carga en diferido: cuando el navegador busca el ancla, todavia no existe.
  useEffect(() => {
    if (window.location.hash.startsWith('#cdm-')) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, []);

  useEffect(() => {
    const reloj = setInterval(() => setMomento(momentoCdm()), 30000);
    return () => clearInterval(reloj);
  }, []);

  const ventana = VENTANAS[momento.luz];

  return (
    <div className="cp-root cdm-streaming" ref={root}>
      <a className="cdm-streaming__boton cdm-streaming__salto" href="#cdm-inicio">Saltar al contenido</a>
      <CabeceraCdm inicio="#cdm-inicio">
        <nav aria-label="Principal"><a href="#cdm-estelar">El estelar</a><a href="#cdm-mesa">La mesa</a><a href="#cdm-participa">Participa</a></nav>
      </CabeceraCdm>

      <section className="cdm-streaming__portada" id="cdm-inicio" tabIndex={-1} aria-labelledby="cdm-titulo">
        <div className="cdm-streaming__presenta">
          <h1 id="cdm-titulo">La isla tiene tema</h1>
          <div>
            <p className="cdm-streaming__entrada">Estamos preparando CDM: un canal en vivo para conversar, reírnos y encontrarnos desde Margarita.</p>
            <div className="cdm-streaming__botones">
              <a className="cdm-streaming__boton" href={INSTAGRAM_CDM} {...externo}>Síguenos en Instagram</a>
              <a className="cdm-streaming__boton cdm-streaming__boton--oscuro" href="#cdm-mesa">Conoce la mesa</a>
            </div>
          </div>
        </div>
        <div className="cdm-streaming__ventana">
          <img key={momento.luz} src={ventana.src} srcSet={`${ventana.chica} 960w, ${ventana.src} 1360w`} sizes="100vw" alt={ventana.alt} width="1360" height="765" fetchPriority="high" />
          <div className="cdm-streaming__hora">
            <svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="18" fill="none" stroke="currentColor" strokeWidth="5" /></svg>
            <p><strong>{momento.enMargarita} en Margarita</strong><span>{momento.local ? `Donde estás, ${momento.local}` : 'Así se ve ahora la ventana'}</span></p>
          </div>
        </div>
        <p className="cdm-streaming__idea">Imagen de idea del estudio. La playa es una foto real de Margarita.</p>
      </section>

      <section className="cdm-streaming__estelar" id="cdm-estelar" aria-labelledby="cdm-estelar-titulo">
        <div className="cdm-streaming__dos">
          <h2 id="cdm-estelar-titulo">Primero, las 10</h2>
          <p className="cdm-streaming__entrada">Empezamos con un solo programa y sumaremos horas hasta acompañarte de 8 de la mañana a 8 de la noche. La fecha está por anunciar.</p>
        </div>
        <ol className="cdm-streaming__horas">
          {HORAS.map((hora) => {
            const estelar = hora === ESTELAR;
            const ahora = hora === momento.hora;
            const clases = [estelar && 'cdm-streaming__hora-estelar', ahora && 'cdm-streaming__hora-ahora'].filter(Boolean).join(' ');
            return (
              <li key={hora} className={clases || undefined} aria-current={ahora ? 'time' : undefined}>
                <strong>{((hora + 11) % 12) + 1} {hora < 12 ? 'a.' : 'p.'}{'\u00a0'}m.</strong>
                {estelar ? <span>El estelar</span> : ahora ? <span>Ahora</span> : <span className="cdm-streaming__oculto">Sin programa todavía</span>}
              </li>
            );
          })}
        </ol>
      </section>

      <section className="cdm-streaming__voces" id="cdm-mesa" aria-labelledby="cdm-mesa-titulo">
        <div className="cdm-streaming__dos">
          <h2 id="cdm-mesa-titulo">Una mesa. Muchas voces.</h2>
          <p className="cdm-streaming__entrada">La vida de la isla tiene historias de sobra. Queremos ponerlas sobre la mesa, con humor, curiosidad y espacio para mirarlas distinto.</p>
        </div>
        <img src={mesa} srcSet={`${mesaM} 800w, ${mesa} 1440w`} sizes="(max-width: 760px) 200vw, 100vw" alt="Tres personas ríen y conversan con micrófonos de CDM, frente a la playa" width="1440" height="562" loading="lazy" decoding="async" />
        <p className="cdm-streaming__idea">Imagen de idea. Las personas no son reales: el elenco está por formarse.</p>
      </section>

      <section className="cdm-streaming__participa" id="cdm-participa" aria-labelledby="cdm-participa-titulo">
        <div className="cdm-streaming__dos">
          <div>
            <h2 id="cdm-participa-titulo">Hay lugar para tu voz</h2>
            <fieldset>
              <legend>¿Qué te acerca a CDM?</legend>
              <div className="cdm-streaming__intereses">
                {INTERESES.map(([nombre], i) => <label key={nombre}><input type="radio" name="cdm-interes" value={nombre} checked={interes === i} onChange={() => setInteres(i)} /><span>{nombre}</span></label>)}
              </div>
            </fieldset>
            <p className="cdm-streaming__entrada cdm-streaming__interes-texto" role="status">{INTERESES[interes][1]}</p>
            <a className="cdm-streaming__boton" href={INSTAGRAM_CDM} {...externo}>Escríbenos a @somoscdmtv</a>
          </div>
          <img src={silla} srcSet={`${sillaM} 640w, ${silla} 1100w`} sizes="(max-width: 760px) 100vw, 45vw" alt="Una silla vacía en la barra, con un micrófono de CDM y la playa detrás" width="1100" height="619" loading="lazy" decoding="async" />
        </div>
      </section>

      <footer className="cdm-streaming__footer">
        <img src={LOGO_CDM} alt="CDM TV" width="938" height="349" loading="lazy" />
        <div><p>Desde la isla de Margarita, Venezuela.</p><p>Una empresa de Grupo Divianco</p></div>
      </footer>
      <div className="cdm-streaming__banner"><DicoTenantBanner /></div>
    </div>
  );
}
