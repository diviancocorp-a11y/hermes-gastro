import { useEffect } from 'react';
import { FUNDACION } from './contenido';

export default function FooterCiudadanos() {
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
    <div className="cdm-wrap">
      <div className="cdm-footer__superior"><p>Fundación sin fines de lucro<br />Venezuela · Desde 2003</p><a href="#inicio">Volver al inicio ↑</a></div>
      <div className="cdm-footer__columnas">
        <nav aria-label="La fundación"><h3>La fundación</h3><a href="#nosotros">Nuestra historia</a><a href="#proyectos">Libertad y Paz</a><a href="#cdm-vision-titulo">Visión para Margarita</a></nav>
        <nav aria-label="Participar"><h3>Participar</h3><a href="#contacto">Conversemos</a><a href="#aportes">Quiero aportar</a><a href="#participa">Alianzas y propuestas</a></nav>
        <div><h3>Contacto</h3><a href={`mailto:${FUNDACION.email}`}>{FUNDACION.email}</a><a href="tel:+582125743464">{FUNDACION.telefono}</a><a href="tel:+584143001727">{FUNDACION.celular}</a><a href="https://wa.me/584143001727" target="_blank" rel="noopener noreferrer">Conversar por WhatsApp</a><address>{FUNDACION.direccion}</address></div>
      </div>
      <div className="cdm-footer__documentos">
        <details><summary>Preguntas frecuentes</summary><h4>¿Cómo puedo participar?</h4><p>Elige un motivo en «Conversemos» y comparte tus datos y tu propuesta. También puedes escribirnos por correo o WhatsApp.</p><h4>¿Puedo hacer un pago en esta página?</h4><p>No. El apartado de aportes permite solicitar una conversación para coordinar una contribución. Este formulario no procesa pagos.</p><h4>¿La obra Libertad y Paz ya está construida?</h4><p>Es un proyecto en desarrollo. Las imágenes y el estudio digital presentan la propuesta artística.</p><h4>¿Las propuestas de Margarita tienen fecha de apertura?</h4><p>Son ideas en desarrollo, sin fechas de apertura anunciadas.</p></details>
        <details id="cdm-privacidad"><summary>Privacidad y datos de contacto</summary><p>La Fundación Ciudadanos del Mundo recibe los datos que compartes en este formulario para gestionar tu solicitud y comunicarse contigo. Se solicitan nombre, correo, número de teléfono y mensaje; los datos adicionales dependen del motivo y son opcionales.</p><p>Las solicitudes se guardan de forma protegida en Dico, plataforma provista por Divianco. Su acceso está restringido al equipo autorizado de la fundación. Evita incluir información sensible que no sea necesaria para tu consulta.</p><p>Para consultar, corregir o solicitar la eliminación de los datos que compartiste, escribe a <a href={`mailto:${FUNDACION.email}`}>{FUNDACION.email}</a>.</p></details>
        <details id="cdm-uso"><summary>Uso del sitio</summary><p>Este sitio presenta la trayectoria, los proyectos y las propuestas de la Fundación Ciudadanos del Mundo. Las iniciativas identificadas como ideas o proyectos en desarrollo no representan obras o servicios ya disponibles.</p><p>Enviar una solicitud inicia una conversación con la fundación. No constituye un pago, una reserva, un acuerdo de colaboración ni una confirmación de participación.</p></details>
        <details id="cdm-almacenamiento"><summary>Cookies y almacenamiento del navegador</summary><p>La bienvenida utiliza el almacenamiento de sesión del navegador para recordar que ya la viste en esta pestaña. Puedes eliminar ese almacenamiento desde la configuración de tu navegador.</p><p>Este formulario no requiere crear una cuenta ni utiliza el almacenamiento del navegador para guardar el contenido de tu consulta.</p></details>
      </div>
      <p className="cdm-footer__nombre">Ciudadanos<br /><em>del</em> Mundo</p>
      <div className="cdm-footer__legal"><p>© {new Date().getFullYear()} {FUNDACION.nombre}<br />RIF {FUNDACION.rif}</p><a className="cdm-footer__dico" href="https://divianco.app" target="_blank" rel="noopener noreferrer">Tecnología Dico <span>Una plataforma de Divianco ↗</span></a></div>
          <details className="cdm-creditos"><summary>Créditos de imágenes</summary><p>Caracas y Ávila: <a href="https://commons.wikimedia.org/wiki/File:Caracas_skyline_and_Avila_mountain_from_my_penthouse.JPG" target="_blank" rel="noopener noreferrer">Flauta</a>, <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 3.0</a>. Playa El Agua: <a href="https://commons.wikimedia.org/wiki/File:Playa_El_Agua_con_banistas_a_lo_lejos.jpg" target="_blank" rel="noopener noreferrer">Wilfredo Rodríguez</a>, <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0</a>. Paisajes de contexto; no representan actividades de la fundación. Propuesta artística «Libertad y Paz», fotografías de la maqueta y del proceso: imágenes facilitadas por la fundación.</p></details>
    </div>
  </footer>;
}
