import { Suspense, useEffect, useRef, useState } from 'react';
import { applyTenantHead } from '../../../lib/tenantHead';
import { lazyReload } from '../../../lib/lazyReload';
import { FUNDACION, INTENCION, INTERESES, VISION, enlaceColaboracion } from './contenido';
import logo from './assets/logo-encuentro.png';
import firmaLateral from './assets/logo-encuentro-lateral.png';
import noche from './assets/escultura-noche.png';
import frontal from './assets/escultura-frontal.png';
import posterior from './assets/escultura-posterior.png';
import proceso from './assets/milagro-camacho-maqueta.png';
import caracas from './assets/caracas-avila.jpg';
import margarita from './assets/margarita-playa.jpg';
import './ciudadanos.css';

const Escultura3D = lazyReload(() => import('./escultura3d/Escultura3D'));

const NAV = [
  { id: 'nosotros', nombre: 'La fundación' },
  { id: 'proyectos', nombre: 'Proyectos' },
  { id: 'participa', nombre: 'Participa' },
];

const VISTAS = [
  { id: 'noche', nombre: 'Vista nocturna', src: noche, alt: 'Render nocturno de la propuesta artística Libertad y Paz, con una figura que alza una rama de olivo y rompe cadenas.', pie: 'Visualización nocturna de la propuesta artística. No es una fotografía de una obra instalada.' },
  { id: 'frontal', nombre: 'Vista frontal', src: frontal, alt: 'Vista frontal de la propuesta de escultura Libertad y Paz, de Milagro Camacho.', pie: 'Vista frontal del proyecto escultórico de Milagro Camacho, 2026.' },
  { id: 'posterior', nombre: 'Vista posterior', src: posterior, alt: 'Vista posterior de la maqueta de Libertad y Paz, con la figura, la rama de olivo y las cadenas sobre su base.', pie: 'Vista posterior de la maqueta, facilitada por la fundación.' },
];

export default function PlantillaCiudadanos() {
  const [menu, setMenu] = useState(false);
  const [vista, setVista] = useState('noche');
  const [interes, setInteres] = useState(INTERESES[0].id);
  const header = useRef(null);
  const menuBtn = useRef(null);
  const root = useRef(null);

  useEffect(() => {
    const tituloAnterior = document.title;
    applyTenantHead({
      biz_name: FUNDACION.nombre,
      slogan: 'Un mundo que se encuentra',
      description: 'Fundación sin fines de lucro en Venezuela desde 2003. Turismo, intercambio cultural y arte para el encuentro, la libertad y la paz.',
      logo_color: getComputedStyle(root.current).getPropertyValue('--cdm-navy').trim(),
      logo_url: logo,
      __slug: 'ciudadanosdelmundo',
    });
    return () => { document.title = tituloAnterior; };
  }, []);

  useEffect(() => {
    if (!menu) return undefined;
    const cerrarFuera = (event) => {
      if (!header.current?.contains(event.target)) setMenu(false);
    };
    const alTecla = (event) => {
      if (event.key !== 'Escape') return;
      setMenu(false);
      menuBtn.current?.focus();
    };
    document.addEventListener('keydown', alTecla);
    document.addEventListener('pointerdown', cerrarFuera);
    document.addEventListener('focusin', cerrarFuera);
    return () => {
      document.removeEventListener('keydown', alTecla);
      document.removeEventListener('pointerdown', cerrarFuera);
      document.removeEventListener('focusin', cerrarFuera);
    };
  }, [menu]);

  useEffect(() => {
    if (!('IntersectionObserver' in window) || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('cdm-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12 });
    root.current?.querySelectorAll('.cdm-reveal').forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="cp-root plantilla-ciudadanos" ref={root}>
      <a className="cdm-skip" href="#cdm-contenido">Saltar al contenido</a>
      <header className="cdm-header" ref={header}>
        <a className="cdm-logo" href="#inicio" aria-label={`${FUNDACION.nombre}, inicio`} onClick={() => setMenu(false)}>
          <img src={firmaLateral} alt="Fundación Ciudadanos del Mundo" width="780" height="305" />
        </a>
        <button type="button" className="cdm-menu" aria-expanded={menu} aria-controls="cdm-nav" ref={menuBtn} onClick={() => setMenu((anterior) => !anterior)}>
          {menu ? 'Cerrar' : 'Menú'}
        </button>
        <nav id="cdm-nav" className={menu ? 'cdm-nav cdm-nav--abierto' : 'cdm-nav'} aria-label="Navegación principal">
          {NAV.map((item) => <a key={item.id} href={`#${item.id}`} onClick={() => setMenu(false)}>{item.nombre}</a>)}
          <a className="cdm-button" href="#contacto" onClick={() => setMenu(false)}>Conversemos</a>
        </nav>
      </header>

      <div id="cdm-contenido" tabIndex={-1}>
        <section className="cdm-hero" id="inicio" aria-labelledby="cdm-titulo">
          <figure className="cdm-masthead">
            <img src={caracas} alt="Caracas al pie del Ávila, paisaje de la ciudad donde tiene sede la fundación." width="1600" height="720" fetchPriority="high" />
            <figcaption>Caracas, Venezuela. Nuestro punto de partida.</figcaption>
          </figure>
          <div className="cdm-wrap cdm-hero__texto">
            <p className="cdm-hero__intro cdm-reveal">Somos la Fundación Ciudadanos del Mundo. Desde Venezuela, construimos una visión de encuentro a través del turismo, el arte y el intercambio cultural.</p>
            <div className="cdm-hero__titulo">
              <h1 id="cdm-titulo" className="cdm-reveal">Un mundo que se <em>encuentra</em></h1>
              <a className="cdm-button cdm-reveal" href="#proyectos">Ver proyectos <span aria-hidden="true">↗</span></a>
            </div>
          </div>
        </section>

        <section className="cdm-nosotros cdm-section" id="nosotros" aria-labelledby="cdm-nosotros-titulo">
          <div className="cdm-wrap cdm-editorial">
            <div className="cdm-desde cdm-reveal"><p>2003</p><span>El año en que comenzó nuestra historia en Venezuela.</span></div>
            <div>
              <h2 id="cdm-nosotros-titulo" className="cdm-reveal">Un mismo <em>latido</em></h2>
              <p className="cdm-lead cdm-reveal">El arte tiende puentes donde antes había distancias.</p>
              <p className="cdm-reveal">Somos una fundación sin fines de lucro establecida en Venezuela. Nos mueve el encuentro entre personas de distintos orígenes y la posibilidad de construir, desde nuestras diferencias, un espacio común.</p>
              <p className="cdm-reveal">Con Milagro Camacho C., escultora y presidenta de la fundación, impulsamos una visión que une turismo, intercambio cultural y creación artística. La libertad y la paz son el horizonte que compartimos.</p>
            </div>
          </div>
        </section>

        <section className="cdm-proyecto cdm-section" id="proyectos" aria-labelledby="cdm-proyecto-titulo">
          <div className="cdm-wrap">
            <div className="cdm-proyecto__apertura">
              <h2 id="cdm-proyecto-titulo" className="cdm-reveal">Libertad y <em>Paz</em></h2>
              <div className="cdm-editorial cdm-proyecto__presentacion">
                <div className="cdm-proyecto__autoria cdm-reveal">
                  <p>Una obra de <strong>Milagro Camacho C.</strong><br />Escultora y presidenta de la fundación.</p>
                  <p className="cdm-proyecto__contexto">Caracas · Proyecto en desarrollo · 2026</p>
                </div>
                <div>
                  <p className="cdm-lead cdm-reveal">Una obra para el encuentro.</p>
                  <p className="cdm-reveal">Una silueta se eleva con una rama de olivo y rompe sus cadenas. A sus pies, un reloj guarda la memoria del tiempo. Esta propuesta de escultura en bronce nace para dejar un testimonio de libertad y paz en Caracas.</p>
                </div>
              </div>
            </div>
            <div className="cdm-proyecto__estudio">
              <Suspense fallback={<p className="cdm-proyecto__carga" role="status">Preparando la vista de la obra…</p>}>
                <Escultura3D />
              </Suspense>
              <p className="cdm-proyecto__interpretacion">Interpretación digital a partir de las vistas de la obra.</p>
            </div>
            <div className="cdm-gallery cdm-reveal" aria-label="Propuesta artística de la escultura">
              <div className="cdm-gallery__controles" role="group" aria-label="Elegir vista principal">
                {VISTAS.map((item) => <button type="button" key={item.id} aria-pressed={vista === item.id} onClick={() => setVista(item.id)}>{item.nombre}</button>)}
              </div>
              <div className="cdm-gallery__frames">
                {VISTAS.map((item) => (
                  <figure key={item.id} className={vista === item.id ? 'cdm-gallery__frame cdm-gallery__frame--principal' : 'cdm-gallery__frame'}>
                    <img src={item.src} alt={item.alt} width="478" height="1024" loading="lazy" />
                    <figcaption>{item.pie}</figcaption>
                  </figure>
                ))}
              </div>
              <p className="cdm-gallery__estado" aria-live="polite">Vista principal: {VISTAS.find((item) => item.id === vista).nombre.toLowerCase()}.</p>
            </div>
            <div className="cdm-proceso">
              <figure className="cdm-proceso__foto cdm-reveal">
                <img src={proceso} alt="Milagro Camacho C. trabaja con sus manos en la maqueta de Libertad y Paz." width="960" height="540" loading="lazy" />
                <figcaption>Milagro Camacho C., durante el proceso de creación de la maqueta.</figcaption>
              </figure>
              <div className="cdm-proceso__autora cdm-reveal">
                <h3>La obra toma forma</h3>
                <p><strong>Milagro Camacho C.</strong><br />Escultora y presidenta de la Fundación Ciudadanos del Mundo.</p>
                <p>Su intención artística nace de la necesidad de dejar un testimonio tangible, permanente y esperanzador para Caracas y para el mundo.</p>
              </div>
            </div>
            <dl className="cdm-simbolos">
              <div className="cdm-reveal"><dt>La libertad</dt><dd>La silueta se eleva y rompe sus ataduras: un espacio para ser y crecer.</dd></div>
              <div className="cdm-reveal"><dt>La paz</dt><dd>La rama de olivo expresa la armonía que sostiene la vida en comunidad.</dd></div>
              <div className="cdm-reveal"><dt>La memoria</dt><dd>La base en forma de reloj recuerda que cada hora y cada esfuerzo forman parte de nuestra historia.</dd></div>
            </dl>
            <div className="cdm-editorial cdm-proyecto__nota">
              <blockquote className="cdm-reveal">«El tiempo es testigo; la libertad y la paz, nuestro legado.»<cite>Milagro Camacho C.</cite></blockquote>
              <details className="cdm-intencion cdm-reveal">
                <summary>Leer la intención artística</summary>
                <div>{INTENCION.map((parrafo) => <p key={parrafo.slice(0, 45)}>{parrafo}</p>)}<p className="cdm-firma">Milagro Camacho C.<br />Escultora y presidenta de la fundación</p></div>
              </details>
            </div>
          </div>
        </section>

        <section className="cdm-vision cdm-section" id="vision" aria-labelledby="cdm-vision-titulo">
          <div className="cdm-wrap">
            <div className="cdm-editorial">
              <p className="cdm-reveal">Una visión para Margarita.<br />Propuestas en etapa de idea.</p>
              <div><h2 id="cdm-vision-titulo" className="cdm-reveal">Imaginamos <em>encuentros</em></h2><p className="cdm-reveal">El mar nos conecta. Pensamos la isla de Margarita como un lugar para compartir voces, conocer otras culturas y tender nuevos vínculos. Estas ideas todavía no tienen fechas de apertura.</p></div>
            </div>
            <div className="cdm-vision__cuerpo">
              <figure className="cdm-vision__paisaje cdm-reveal"><img src={margarita} alt="Playa El Agua, en la isla de Margarita: paisaje de contexto de las propuestas futuras." width="1200" height="900" loading="lazy" /><figcaption>Playa El Agua, isla de Margarita. Paisaje de contexto.</figcaption></figure>
              <div className="cdm-vision__ideas">
                {VISION.map((item) => <article key={item.nombre} className="cdm-reveal"><h3>{item.nombre}</h3><p className="cdm-vision__propuesta">{item.propuesta}</p><p>{item.texto}</p></article>)}
              </div>
            </div>
          </div>
        </section>

        <section className="cdm-participa cdm-section" id="participa" aria-labelledby="cdm-participa-titulo">
          <div className="cdm-wrap cdm-editorial">
            <p className="cdm-participa__frase cdm-reveal">Hay muchas formas<br />de encontrarnos.</p>
            <div>
              <h2 id="cdm-participa-titulo" className="cdm-reveal">Sé parte</h2>
              <p className="cdm-reveal">Artistas, delegaciones, organizaciones y personas con ganas de colaborar: abramos una conversación.</p>
              <div className="cdm-participa__eleccion cdm-reveal">
                <label htmlFor="cdm-interes">¿Cómo te gustaría participar?</label>
                <select id="cdm-interes" value={interes} onChange={(event) => setInteres(event.target.value)}>{INTERESES.map((item) => <option key={item.id} value={item.id}>{item.nombre}</option>)}</select>
                <a className="cdm-button" href={enlaceColaboracion(interes)}>Escribir a la fundación <span aria-hidden="true">↗</span></a>
                <p className="cdm-nota">Se abrirá tu aplicación de correo con el tema elegido. También puedes escribirnos directamente.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="cdm-contacto cdm-section" id="contacto" aria-labelledby="cdm-contacto-titulo">
          <div className="cdm-wrap cdm-editorial">
            <h2 id="cdm-contacto-titulo" className="cdm-reveal">Conversemos</h2>
            <div className="cdm-contacto__datos">
              <a className="cdm-contacto__email cdm-reveal" href={`mailto:${FUNDACION.email}`}>{FUNDACION.email}</a>
              <p className="cdm-reveal"><a href="tel:+582125743464">{FUNDACION.telefono}</a><br /><a href="tel:+584143001727">{FUNDACION.celular}</a></p>
              <address className="cdm-reveal">{FUNDACION.direccion}</address>
              <a className="cdm-button cdm-reveal" href="https://wa.me/584143001727" target="_blank" rel="noopener noreferrer">Conversar por WhatsApp <span aria-hidden="true">↗</span></a>
            </div>
          </div>
        </section>
      </div>

      <footer className="cdm-footer">
        <div className="cdm-wrap">
          <div className="cdm-footer__superior"><p>Fundación sin fines de lucro<br />Venezuela · Desde 2003</p><a href="#inicio">Volver al inicio ↑</a></div>
          <p className="cdm-footer__nombre">Ciudadanos<br /><em>del</em> Mundo</p>
          <div className="cdm-footer__legal"><p>RIF {FUNDACION.rif}</p><p>Creado por <a href="https://divianco.app" target="_blank" rel="noopener noreferrer">Divianco</a></p></div>
          <details className="cdm-creditos"><summary>Créditos de imágenes</summary><p>Caracas y Ávila: <a href="https://commons.wikimedia.org/wiki/File:Caracas_skyline_and_Avila_mountain_from_my_penthouse.JPG" target="_blank" rel="noopener noreferrer">Flauta</a>, <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 3.0</a>. Playa El Agua: <a href="https://commons.wikimedia.org/wiki/File:Playa_El_Agua_con_banistas_a_lo_lejos.jpg" target="_blank" rel="noopener noreferrer">Wilfredo Rodríguez</a>, <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0</a>. Paisajes de contexto; no representan actividades de la fundación. Propuesta artística «Libertad y Paz», fotografías de la maqueta y del proceso: imágenes facilitadas por la fundación.</p></details>
        </div>
      </footer>
    </div>
  );
}
