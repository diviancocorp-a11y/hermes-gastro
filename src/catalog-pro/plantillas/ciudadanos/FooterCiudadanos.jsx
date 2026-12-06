import { useEffect } from 'react';
import { FUNDACION } from './contenido';
import firmaLateral from './assets/logo-encuentro-lateral.png';

function IconoContacto({ tipo }) {
  return <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {tipo === 'email' ? <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 6 8 6 8-6" /></> : tipo === 'instagram' ? <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r=".6" /></> : tipo === 'whatsapp' ? <><path d="M20.5 11.5a8.5 8.5 0 0 1-12.8 7.3L3 20l1.3-4.5A8.5 8.5 0 1 1 20.5 11.5Z" /><path d="m8 7 2 3-1 1c1 2 2 3 4 4l1-1 3 1c0 2-1 3-3 2-4-1-7-4-8-7 0-2 1-3 2-3Z" /></> : <path d="m7 3 3 5-2 2c1.5 3 3 4.5 6 6l2-2 5 3c-1 4-4 5-8 2S5 13 3 8 4 3 7 3Z" />}
  </svg>;
}

export default function FooterCiudadanos() {
  const instagram = /^https:\/\/(www\.)?instagram\.com\//.test(FUNDACION.instagram || '') ? FUNDACION.instagram : null;
  useEffect(() => {
    const abrirDocumento = (hash = window.location.hash) => {
      if (typeof hash !== 'string') hash = window.location.hash;
      if (!['#cdm-privacidad', '#cdm-uso', '#cdm-almacenamiento'].includes(hash)) return;
      const documento = document.getElementById(hash.slice(1));
      if (!documento) return;
      documento.open = true;
      documento.querySelector('summary').focus({ preventScroll: true });
    };
    const desdeEnlace = (event) => {
      const enlace = event.target.closest?.('a');
      if (enlace) abrirDocumento(enlace.getAttribute('href'));
    };
    abrirDocumento();
    window.addEventListener('hashchange', abrirDocumento);
    document.addEventListener('click', desdeEnlace);
    return () => {
      window.removeEventListener('hashchange', abrirDocumento);
      document.removeEventListener('click', desdeEnlace);
    };
  }, []);
  return <footer className="cdm-footer">
    <div className="cdm-footer__apertura"><div className="cdm-wrap cdm-footer__cabecera">
      <div className="cdm-footer__marca"><a href="#inicio" aria-label="Fundación Ciudadanos del Mundo, volver al inicio"><img src={firmaLateral} width="780" height="305" alt="Fundación Ciudadanos del Mundo" loading="lazy" /></a><p>Venezuela · Desde 2003</p></div>
      <div className="cdm-footer__canales"><div className="cdm-footer__burbujas">
        <a href="https://wa.me/584143001727" target="_blank" rel="noopener noreferrer" aria-label="Conversar por WhatsApp"><IconoContacto tipo="whatsapp" /></a>
        {instagram ? <a href={instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram de la fundación"><IconoContacto tipo="instagram" /></a> : <button type="button" disabled aria-label="Instagram, perfil por confirmar"><IconoContacto tipo="instagram" /></button>}
        <a href={`mailto:${FUNDACION.email}`} aria-label="Escribir por correo electrónico"><IconoContacto tipo="email" /></a>
        <a href="tel:+582125743464" aria-label={`Llamar al ${FUNDACION.telefono}`}><IconoContacto tipo="telefono" /></a>
      </div>{!instagram && <p>Instagram · perfil por confirmar</p>}</div>
      <a className="cdm-button" href="#contacto">Conversemos <span aria-hidden="true">↗</span></a>
    </div></div>
    <div className="cdm-wrap">

      <div className="cdm-footer__faq">        <details><summary>Preguntas frecuentes</summary><h4>¿Cómo puedo participar?</h4><p>Elige un motivo en «Conversemos» y comparte tus datos y tu propuesta. También puedes escribirnos por correo o WhatsApp.</p><h4>¿Puedo hacer un pago en esta página?</h4><p>No. El apartado de aportes permite solicitar una conversación para coordinar una contribución. Este formulario no procesa pagos.</p><h4>¿La obra Libertad y Paz ya está construida?</h4><p>Es un proyecto en desarrollo. Las imágenes y el estudio digital presentan la propuesta artística.</p><h4>¿Las propuestas de Margarita tienen fecha de apertura?</h4><p>Son ideas en desarrollo, sin fechas de apertura anunciadas.</p></details></div>
      <div className="cdm-footer__columnas">
        <nav aria-label="La fundación"><h3>La fundación</h3><a href="#nosotros">Nuestra historia</a><a href="#proyectos">Libertad y Paz</a><a href="#cdm-vision-titulo">Visión para Margarita</a></nav>
        <nav aria-label="Participar"><h3>Participar</h3><a href="#contacto">Conversemos</a><a href="#aportes">Quiero aportar</a><a href="#participa">Alianzas y propuestas</a></nav>
        <div><h3>Contacto</h3><a href={`mailto:${FUNDACION.email}`}>{FUNDACION.email}</a><a href="tel:+582125743464">{FUNDACION.telefono}</a><a href="tel:+584143001727">{FUNDACION.celular}</a><a href="https://wa.me/584143001727" target="_blank" rel="noopener noreferrer">Conversar por WhatsApp</a><address>{FUNDACION.direccion}</address></div>
      </div>
      <div className="cdm-footer__documentos">

        <details id="cdm-privacidad"><summary>Privacidad y datos de contacto</summary><p>La Fundación Ciudadanos del Mundo recibe los datos que compartes en este formulario para gestionar tu solicitud y comunicarse contigo. Se solicitan nombre, correo, número de teléfono y mensaje; los datos adicionales dependen del motivo y son opcionales.</p><p>Las solicitudes se guardan de forma protegida en Dico, plataforma provista por Divianco. Su acceso está restringido al equipo autorizado de la fundación. Evita incluir información sensible que no sea necesaria para tu consulta.</p><p>Para consultar, corregir o solicitar la eliminación de los datos que compartiste, escribe a <a href={`mailto:${FUNDACION.email}`}>{FUNDACION.email}</a>.</p></details>
        <details id="cdm-uso"><summary>Uso del sitio</summary><p>Este sitio presenta la trayectoria, los proyectos y las propuestas de la Fundación Ciudadanos del Mundo. Las iniciativas identificadas como ideas o proyectos en desarrollo no representan obras o servicios ya disponibles.</p><p>Enviar una solicitud inicia una conversación con la fundación. No constituye un pago, una reserva, un acuerdo de colaboración ni una confirmación de participación.</p></details>
        <details id="cdm-almacenamiento"><summary>Cookies y almacenamiento del navegador</summary><p>La bienvenida utiliza el almacenamiento de sesión del navegador para recordar que ya la viste en esta pestaña. Puedes eliminar ese almacenamiento desde la configuración de tu navegador.</p><p>Este formulario no requiere crear una cuenta ni utiliza el almacenamiento del navegador para guardar el contenido de tu consulta.</p></details>
      </div>
          <details className="cdm-creditos"><summary>Créditos de imágenes</summary><p>Caracas y Ávila: <a href="https://commons.wikimedia.org/wiki/File:Caracas_skyline_and_Avila_mountain_from_my_penthouse.JPG" target="_blank" rel="noopener noreferrer">Flauta</a>, <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 3.0</a>. Playa El Agua: <a href="https://commons.wikimedia.org/wiki/File:Playa_El_Agua_con_banistas_a_lo_lejos.jpg" target="_blank" rel="noopener noreferrer">Wilfredo Rodríguez</a>, <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0</a>. Paisajes de contexto; no representan actividades de la fundación. Propuesta artística «Libertad y Paz», fotografías de la maqueta y del proceso: imágenes facilitadas por la fundación.</p></details>
      <div className="cdm-footer__legal"><p>© {new Date().getFullYear()} {FUNDACION.nombre}<br />RIF {FUNDACION.rif}</p></div>
      <a className="cdm-footer__dico" href="https://divianco.app" target="_blank" rel="noopener noreferrer">Tecnología Dico <span>Una plataforma de Divianco ↗</span></a>
    </div>
  </footer>;
}
