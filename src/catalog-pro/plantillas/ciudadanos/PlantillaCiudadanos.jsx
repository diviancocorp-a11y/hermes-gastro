import { Suspense, useEffect, useRef, useState } from 'react';
import { applyTenantHead } from '../../../lib/tenantHead';
import { lazyReload } from '../../../lib/lazyReload';
import { FUNDACION, INTENCION, INTERESES, VISION, enlaceColaboracion } from './contenido';
import logo from './assets/logo-encuentro.png';
import firmaLateral from './assets/logo-encuentro-lateral.png';
import proceso from './assets/milagro-camacho-maqueta.png';
import archivo from './assets/archivo-encuentro-rumania.png';
import caracas from './assets/caracas-avila.jpg';
import margarita from './assets/margarita-playa.jpg';
import './ciudadanos.css';
import BienvenidaCiudadanos from './BienvenidaCiudadanos';

const Escultura3D = lazyReload(() => import('./escultura3d/Escultura3D'));

const NAV = [
  { id: 'nosotros', nombre: 'La fundación' },
  { id: 'proyectos', nombre: 'Proyectos' },
  { id: 'participa', nombre: 'Participa' },
];

export default function PlantillaCiudadanos() {
  const [menu, setMenu] = useState(false);
  const [interes, setInteres] = useState(INTERESES[0].id);
  const header = useRef(null);
  const menuBtn = useRef(null);
  const carta = useRef(null);
  const cartaBtn = useRef(null);
  const root = useRef(null);

  useEffect(() => {
    const pagina = root.current;
    let frame = 0;
    const medir = () => {
      frame = 0;
      const alto = header.current.getBoundingClientRect().height;
      pagina.style.setProperty('--cdm-header-height', `${alto}px`);
      const recorrido = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const progreso = recorrido ? Math.min(1, Math.max(0, window.scrollY / recorrido)) : 0;
      pagina.style.setProperty('--cdm-reading-progress', String(progreso));
    };
    const programar = () => {
      if (!frame) frame = window.requestAnimationFrame(medir);
    };
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(programar);
    observer?.observe(pagina);
    observer?.observe(header.current);
    window.addEventListener('scroll', programar, { passive: true });
    window.addEventListener('resize', programar);
    programar();
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', programar);
      window.removeEventListener('resize', programar);
      observer?.disconnect();
    };
  }, []);

  const abrirIntencion = () => {
    carta.current.showModal();
    carta.current.querySelector('.cdm-carta__cuerpo').scrollTop = 0;
  };
  const cerrarIntencion = () => carta.current.close();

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
      <BienvenidaCiudadanos>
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
        <span className="cdm-lectura" aria-hidden="true" />
      </header>

      <div id="cdm-contenido" tabIndex={-1}>
        <section className="cdm-hero" id="inicio" aria-labelledby="cdm-titulo">
          <figure className="cdm-masthead">
            <img src={caracas} alt="Caracas al pie del Ávila, paisaje de la ciudad donde tiene sede la fundación." width="1920" height="1440" fetchPriority="high" />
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
          <div className="cdm-wrap cdm-archivo">
            <figure className="cdm-reveal">
              <a href={archivo} target="_blank" rel="noopener noreferrer" aria-label="Abrir el recorte histórico completo en una pestaña nueva"><img src={archivo} alt="Vista parcial de un recorte sobre un traje típico rumano, con fotografías de un encuentro cultural." width="720" height="1280" loading="lazy" /></a>
              <figcaption>Archivo proporcionado por la fundación.</figcaption>
            </figure>
            <div className="cdm-reveal">
              <h3>Un encuentro con Rumania</h3>
              <p>Este recorte recoge la entrega de un traje típico rumano. Su pie de foto menciona a Milagro Camacho en compañía del embajador rumano.</p>
              <a className="cdm-carta-link" href={archivo} target="_blank" rel="noopener noreferrer"><span>Abrir el recorte completo</span><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 19 19 5M5 5h14v14" /></svg></a>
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
                  <p className="cdm-reveal">Una silueta alza una rama de olivo y rompe sus cadenas. Sobre un reloj que guarda la memoria del tiempo, la propuesta en bronce une libertad y paz.</p>
                </div>
              </div>
            </div>
            <div className="cdm-proyecto__estudio">
              <Suspense fallback={<p className="cdm-proyecto__carga" role="status">Preparando la vista de la obra…</p>}>
                <Escultura3D />
              </Suspense>
              <p className="cdm-proyecto__interpretacion">Estudio conceptual de levitación magnética e iluminación nocturna.</p>
            </div>
          </div>
          <div className="cdm-proyecto__papel">
            <div className="cdm-wrap">
            <div className="cdm-proyecto__nota">
              <blockquote className="cdm-reveal">«El tiempo es testigo; la <em>libertad y la paz</em>, nuestro legado.»<cite>Milagro Camacho C.</cite></blockquote>
              <div className="cdm-proyecto__lectura cdm-reveal">
                <button type="button" className="cdm-carta-link" ref={cartaBtn} onClick={abrirIntencion}><span>Leer la intención artística</span><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 19 19 5M5 5h14v14" /></svg></button>
              </div>
            </div>
            <div className="cdm-proceso">
              <figure className="cdm-proceso__foto cdm-reveal">
                <img src={proceso} alt="Milagro Camacho C. trabaja con sus manos en la maqueta de Libertad y Paz." width="960" height="540" loading="lazy" />
                <figcaption>Milagro Camacho C., durante el proceso de creación de la maqueta.</figcaption>
              </figure>
              <div className="cdm-proceso__autora cdm-reveal">
                <h3>La obra toma forma</h3>
                <p>Milagro Camacho C., escultora y presidenta de la fundación, busca dejar un testimonio de libertad y paz para Caracas y para el mundo.</p>
              </div>
            </div>
            </div>
          </div>
          <div className="cdm-proyecto__significados">
            <div className="cdm-wrap">
            <dl className="cdm-simbolos">
              <div className="cdm-reveal"><dt>La libertad</dt><dd>La silueta se eleva y rompe sus ataduras: un espacio para ser y crecer.</dd></div>
              <div className="cdm-reveal"><dt>La paz</dt><dd>La rama de olivo expresa la armonía que sostiene la vida en comunidad.</dd></div>
              <div className="cdm-reveal"><dt>La memoria</dt><dd>El reloj guarda la memoria del tiempo y se detiene a las 5:21 a. m.: la hora de Venezuela del anuncio de la captura de Nicolás Maduro, el 3 de enero de 2026. Para la fundación, simboliza el cierre de una etapa y la mirada hacia el futuro del país.<a className="cdm-simbolos__fuente" href="https://www.cftc.gov/media/13761/EnfGannonKenVanDykeComplaint042326/download" target="_blank" rel="noopener noreferrer">Referencia documental del anuncio</a></dd></div>
            </dl>
            <dialog className="cdm-carta" ref={carta} aria-labelledby="cdm-carta-titulo" aria-describedby="cdm-carta-intro" onCancel={(event) => { event.preventDefault(); cerrarIntencion(); }} onClose={() => cartaBtn.current?.focus()}>
              <div className="cdm-carta__barra"><button type="button" className="cdm-carta__cerrar" aria-label="Cerrar carta" onClick={cerrarIntencion}><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6 6 12 12M18 6 6 18" /></svg></button></div>
              <div className="cdm-carta__cuerpo">
              <h2 id="cdm-carta-titulo">Libertad y <em>Paz</em></h2>
              <p id="cdm-carta-intro" className="cdm-carta__intro">Nota de intención artística de Milagro Camacho C.</p>
              <div className="cdm-carta__texto">{INTENCION.map((parrafo) => <p key={parrafo.slice(0, 45)}>{parrafo}</p>)}</div>
              <p className="cdm-carta__firma">Milagro Camacho C.<br /><span>Escultora y presidenta de la Fundación Ciudadanos del Mundo</span></p>
              </div>
            </dialog>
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
      </BienvenidaCiudadanos>
    </div>
  );
}
