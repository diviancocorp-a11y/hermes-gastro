import { useEffect, useRef, useState } from 'react';
import { fetchCatalog } from '../../../services/catalog';
import { applyTenantHead } from '../../../lib/tenantHead';
import estudio from './assets/estudio.webp';
import pantalla from './assets/pantalla.webp';
import objetos from './assets/objetos.webp';
import encuentro from './assets/encuentro.webp';
import './cdm-streaming.css';

const LOGO = '/brand/cdm/logo.svg';
const AVATAR = '/brand/cdm/avatar.svg';
const HEAD_SELECTORS = ['meta[name="description"]', 'meta[name="theme-color"]', 'link[rel="icon"]', 'link[rel="apple-touch-icon"]', 'link[rel="manifest"]'];

function contactoWhatsApp(value) {
  const phone = String(value || '').replace(/\D/g, '');
  return phone.length >= 8 && phone.length <= 15 ? `https://wa.me/${phone}` : null;
}

function Propuesta({ imagen, alt, titulo, children, className = '', eager = false }) {
  return (
    <figure className={`cdm-streaming__propuesta ${className}`}>
      <img src={imagen} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" width="1672" height="941" />
      <figcaption><strong>{titulo}</strong><span>{children}</span></figcaption>
    </figure>
  );
}

export default function PlantillaCdm() {
  const root = useRef(null);
  const [contacto, setContacto] = useState(null);
  const [interes, setInteres] = useState('participar');

  useEffect(() => {
    const titulo = document.title;
    const guardados = HEAD_SELECTORS.map((selector) => ({ selector, nodos: [...document.head.querySelectorAll(selector)].map((node) => node.cloneNode(true)) }));
    const color = getComputedStyle(root.current).getPropertyValue('--cdm-streaming-violet').trim();
    const tema = document.body.getAttribute('data-cp-theme');
    const listo = document.body.getAttribute('data-cp-theme-listo');
    let temaCache;
    try { temaCache = localStorage.getItem('cp_theme'); } catch { /* Sin almacenamiento local. */ }
    applyTenantHead({ biz_name: 'CDM', slogan: 'La isla tiene tema', description: 'Un proyecto de streaming y entretenimiento desde Isla de Margarita, Venezuela. Conversación, humor y cultura. Estamos preparando el canal.', logo_color: color, logo_url: LOGO, favicon_url: AVATAR, catalog_theme: 'carbon', __slug: 'cdm' });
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

  useEffect(() => {
    let vigente = true;
    fetchCatalog().then((data) => {
      if (vigente) setContacto(contactoWhatsApp(data?.settings?.whatsapp));
    }).catch(() => { /* La presentacion sigue disponible sin contactos configurados. */ });
    return () => { vigente = false; };
  }, []);

  const intereses = {
    participar: 'Queremos abrir la conversación a las voces de la isla y a quienes la llevan consigo, estén donde estén.',
    marcas: 'Estamos dando forma a espacios para marcas que quieran acompañar el proyecto, sus contenidos y sus encuentros.',
    eventos: 'Imaginamos encuentros donde la comunidad pueda conocerse y compartir más allá de una pantalla.',
  };

  const asunto = interes === 'marcas' ? 'conversar sobre mi marca' : interes === 'eventos' ? 'conocer los futuros encuentros' : 'participar en el proyecto';
  const mensaje = `Hola, CDM. Me interesa ${asunto}.`;

  return (
    <div className="cp-root cdm-streaming" ref={root}>
      <header className="cdm-streaming__header">
        <a href="#cdm-inicio" className="cdm-streaming__home" aria-label="CDM, inicio"><img src={LOGO} alt="CDM TV" width="938" height="349" /></a>
        <nav aria-label="Navegación de CDM"><a href="#cdm-proyecto">El proyecto</a><a href="#cdm-participa">Participa</a></nav>
      </header>

      <section className="cdm-streaming__hero" id="cdm-inicio" aria-labelledby="cdm-titulo">
        <div className="cdm-streaming__hero-copy">
          <h1 id="cdm-titulo">La isla<br />tiene tema.</h1>
          <p>Estamos preparando CDM: un canal de streaming para conversar, reírnos y encontrarnos desde Margarita.</p>
          <a className="cdm-streaming__boton" href="#cdm-proyecto">Conoce el proyecto <span aria-hidden="true">↗</span></a>
        </div>
        <Propuesta imagen={estudio} alt="Visualización de un estudio de conversación con ventanales frente a una playa al atardecer." titulo="Así imaginamos el estudio" eager>Imagen conceptual generada con IA. El estudio y el elenco todavía son una propuesta.</Propuesta>
      </section>

      <section className="cdm-streaming__proyecto" id="cdm-proyecto" aria-labelledby="cdm-proyecto-titulo">
        <h2 id="cdm-proyecto-titulo">Una mesa.<br />Muchas voces.</h2>
        <div className="cdm-streaming__manifiesto">
          <p>La vida de la isla tiene historias de sobra. Queremos ponerlas sobre la mesa, con humor, curiosidad y espacio para mirarlas distinto.</p>
          <dl>
            <div><dt>Conversación</dt><dd>Las historias cotidianas, las preguntas y los temas que nos dan ganas de hablar.</dd></div>
            <div><dt>Cultura</dt><dd>La música, el talento y las maneras de vivir que hacen de Margarita un punto de encuentro.</dd></div>
            <div><dt>Comunidad</dt><dd>Quienes están aquí y quienes llevan la isla consigo. La conversación también se construye del otro lado.</dd></div>
          </dl>
        </div>
      </section>

      <section className="cdm-streaming__pantalla" aria-labelledby="cdm-pantalla-titulo">
        <div className="cdm-streaming__section-copy"><h2 id="cdm-pantalla-titulo">De la isla<br />a tu pantalla.</h2><p>Imaginamos programas para acompañarte y momentos para compartir. El formato, los conductores y la programación están en desarrollo.</p></div>
        <Propuesta imagen={pantalla} alt="Ejemplo gráfico de una miniatura de CDM en violeta y lima con tres personas conversando." titulo="Una primera idea de pantalla">Miniatura conceptual con personas ficticias. No corresponde a un episodio publicado.</Propuesta>
      </section>

      <section className="cdm-streaming__fuera" aria-labelledby="cdm-fuera-titulo">
        <div className="cdm-streaming__section-copy"><h2 id="cdm-fuera-titulo">Fuera<br />de la pantalla.</h2><p>Estamos pensando la marca en objetos que nos acompañen y encuentros que nos acerquen. Todavía no hay productos ni entradas a la venta.</p></div>
        <div className="cdm-streaming__objetos">
          <Propuesta imagen={objetos} alt="Propuesta de remera, gorra, taza, botella y stickers de CDM en violeta, lima y negro." titulo="Llevar CDM contigo">Merchandising conceptual generado con IA. Productos y disponibilidad por definir.</Propuesta>
          <Propuesta imagen={encuentro} alt="Propuesta de un espacio de CDM junto a la playa con mostrador, bandera y banner." titulo="Encontrarnos en la isla">Activación conceptual generada con IA. No anuncia un evento confirmado.</Propuesta>
        </div>
      </section>

      <section className="cdm-streaming__participa" id="cdm-participa" aria-labelledby="cdm-participa-titulo">
        <h2 id="cdm-participa-titulo">Hay lugar<br />para tu voz.</h2>
        <div className="cdm-streaming__contacto">
          <fieldset><legend>¿Qué te acerca a CDM?</legend><div className="cdm-streaming__intereses">{[['participar', 'Participar'], ['marcas', 'Mi marca'], ['eventos', 'Encuentros']].map(([valor, nombre]) => <label key={valor}><input type="radio" name="cdm-interes" value={valor} checked={interes === valor} onChange={() => setInteres(valor)} /><span>{nombre}</span></label>)}</div></fieldset>
          <p className="cdm-streaming__interes-texto" aria-live="polite">{intereses[interes]}</p>
          {contacto ? <a className="cdm-streaming__boton cdm-streaming__boton--oscuro" href={`${contacto}?text=${encodeURIComponent(mensaje)}`} target="_blank" rel="noreferrer">Conversar con CDM <span aria-hidden="true">↗</span></a> : <p className="cdm-streaming__pendiente">Estamos preparando los canales de contacto. Aquí compartiremos las novedades del lanzamiento.</p>}
        </div>
      </section>

      <footer className="cdm-streaming__footer">
        <img src={LOGO} alt="CDM TV" width="938" height="349" loading="lazy" />
        <div><p>Desde Isla de Margarita, Venezuela.<br />Un proyecto en preparación.</p><a href="/admin">Acceso al equipo <span aria-hidden="true">↗</span></a></div>
      </footer>
    </div>
  );
}
