import { useEffect, useRef, useState } from 'react';
import { submitFoundationContact } from '../../../services/foundationContact';
import { FUNDACION } from './contenido';

const MOTIVOS = [
  ['aporte', 'Quiero aportar', 'Acompañar una obra o la labor de la fundación.'],
  ['embajada', 'Represento una embajada o delegación', 'Abrir un vínculo entre culturas e instituciones.'],
  ['artista', 'Soy artista', 'Compartir mi trabajo y explorar una colaboración.'],
  ['evento', 'Tengo una idea para un evento', 'Proponer un encuentro, una actividad o un intercambio.'],
  ['otro', 'Quiero conversar sobre otro tema', 'Contarnos una consulta o una propuesta.'],
];
const INICIAL = { name: '', email: '', phone: '', message: '', organization: '', country: '', discipline: '', portfolio: '', project: 'libertad-y-paz', consent: false, website: '' };
const LIMITES = { name: 120, email: 254, phone: 30, message: 3000, organization: 160, country: 80, discipline: 120, portfolio: 500 };

export default function ContactoCiudadanos() {
  const [categoria, setCategoria] = useState(null);
  const [datos, setDatos] = useState(INICIAL);
  const [errores, setErrores] = useState({});
  const [estado, setEstado] = useState('inicio');
  const [fallo, setFallo] = useState('');
  const [paso, setPaso] = useState(1);
  const titulo = useRef(null);
  const solicitud = useRef(null);
  const enfocar = useRef(false);
  const montado = useRef(true);
  const pendiente = useRef(false);

  useEffect(() => {
    montado.current = true;
    return () => { montado.current = false; };
  }, []);
  useEffect(() => {
    const desdeEnlace = (event) => {
      if (window.location.hash !== '#aportes' || pendiente.current) return;
      if (event) enfocar.current = true;
      setCategoria('aporte'); setPaso(1); setEstado('datos'); setErrores({}); setFallo('');
    };
    desdeEnlace();
    window.addEventListener('hashchange', desdeEnlace);
    return () => window.removeEventListener('hashchange', desdeEnlace);
  }, []);
  useEffect(() => {
    if (!enfocar.current) return;
    enfocar.current = false;
    titulo.current?.focus({ preventScroll: true });
    titulo.current?.scrollIntoView?.({ block: 'start', behavior: 'instant' });
  }, [categoria, estado, paso]);

  const elegir = (valor) => {
    if (pendiente.current) return;
    enfocar.current = true;
    setCategoria(valor); setPaso(1); setEstado('datos'); setErrores({}); setFallo('');
    solicitud.current = null;
    if (valor === 'aporte') window.history.replaceState(null, '', '#aportes');
  };
  const volver = () => {
    enfocar.current = true; setCategoria(null); setEstado('inicio'); setErrores({}); setFallo('');
    if (window.location.hash === '#aportes') window.history.replaceState(null, '', '#contacto');
  };
  const cambiar = (event) => {
    const { name, value, checked, type } = event.target;
    setDatos((actual) => ({ ...actual, [name]: type === 'checkbox' ? checked : value }));
    setErrores((actual) => ({ ...actual, [name]: undefined }));
    solicitud.current = null;
  };
  const ir = (etapa) => {
    enfocar.current = true; setPaso(etapa); setErrores({}); setFallo('');
  };
  const validar = (etapa = 0) => {
    const problemas = {};
    if (datos.name.trim().length < 2) problemas.name = 'Escribe tu nombre (al menos dos caracteres).';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.email.trim())) problemas.email = 'Escribe un correo válido, por ejemplo nombre@correo.com.';
    if (!/^\+?[0-9 ()-]{7,29}$/.test(datos.phone.trim()) || datos.phone.replace(/\D/g, '').length < 8 || datos.phone.replace(/\D/g, '').length > 15) problemas.phone = 'Escribe tu número con el código de país.';
    if (!datos.message.trim()) problemas.message = 'Cuéntanos brevemente tu propuesta o consulta.';
    if (datos.portfolio.trim() && categoria === 'artista') {
      try { const url = new URL(datos.portfolio); if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw new Error(); } catch { problemas.portfolio = 'Usa un enlace completo que comience con https:// o http://.'; }
    }
    if (!datos.consent) problemas.consent = 'Necesitamos tu autorización para responder a esta solicitud.';
    const campos = etapa === 1 ? ['message', 'portfolio'] : etapa === 2 ? ['name', 'email', 'phone'] : etapa === 3 ? ['consent'] : Object.keys(problemas);
    return Object.fromEntries(Object.entries(problemas).filter(([name]) => campos.includes(name)));

  };
  const continuar = (event) => {
    event.preventDefault();
    const problemas = validar(paso); setErrores(problemas);
    if (Object.keys(problemas).length) {
      event.currentTarget.elements.namedItem(Object.keys(problemas)[0])?.focus();
      return;
    }
    ir(paso + 1);
  };
  const enviar = async (event) => {
    event.preventDefault();
    if (pendiente.current) return;
    const problemas = validar(); setErrores(problemas); setFallo('');
    if (Object.keys(problemas).length) {
      event.currentTarget.elements.namedItem(Object.keys(problemas)[0])?.focus();
      return;
    }
    pendiente.current = true; setEstado('enviando');
    solicitud.current ||= crypto.randomUUID();
    const payload = { request_id: solicitud.current, category: categoria, name: datos.name.trim(), email: datos.email.trim(), phone: datos.phone.trim(), message: datos.message.trim(), consent: true, website: datos.website };
    if (categoria === 'aporte') payload.project = datos.project;
    if (['embajada', 'evento', 'otro'].includes(categoria) && datos.organization.trim()) payload.organization = datos.organization.trim();
    if (categoria === 'embajada' && datos.country.trim()) payload.country = datos.country.trim();
    if (categoria === 'artista') {
      if (datos.discipline.trim()) payload.discipline = datos.discipline.trim();
      if (datos.portfolio.trim()) payload.portfolio = datos.portfolio.trim();
    }
    try {
      await submitFoundationContact(payload);
      if (montado.current) { enfocar.current = true; setEstado('enviado'); }
    } catch (error) {
      if (montado.current) { setEstado('datos'); setFallo(error.message || 'No pudimos enviar tu solicitud. Puedes intentarlo de nuevo.'); }
    } finally { pendiente.current = false; }
  };
  const campo = (name, label, tipo = 'text', opcional = false) => <div className={name === 'message' ? 'cdm-form__campo cdm-form__campo--ancho' : 'cdm-form__campo'} key={name}>
    <label htmlFor={`cdm-${name}`}>{label}{opcional && <span> (opcional)</span>}</label>
    {name === 'message' ? <textarea id={`cdm-${name}`} name={name} rows={3} maxLength={LIMITES[name]} value={datos[name]} onChange={cambiar} required aria-invalid={!!errores[name]} aria-describedby={errores[name] ? `cdm-error-${name}` : undefined} /> : <input id={`cdm-${name}`} name={name} type={tipo} maxLength={LIMITES[name]} value={datos[name]} onChange={cambiar} required={!opcional} autoComplete={{ name: 'name', email: 'email', phone: 'tel', organization: 'organization', country: 'country-name' }[name]} aria-invalid={!!errores[name]} aria-describedby={errores[name] ? `cdm-error-${name}` : undefined} />}
    {errores[name] && <p className="cdm-form__error" id={`cdm-error-${name}`}>{errores[name]}</p>}
  </div>;

  return <section className="cdm-contacto cdm-section" id="contacto" aria-labelledby="cdm-contacto-titulo">
    <span id="participa" className="cdm-contacto__ancla" aria-hidden="true" />
    <div className="cdm-wrap cdm-editorial">
      <div><h2 id="cdm-contacto-titulo">Conversemos</h2><p>Hay muchas formas de encontrarnos. Elige cómo te gustaría participar.</p></div>
      <div className="cdm-contacto__flujo">
        {!categoria && <><h3 ref={titulo} tabIndex={-1}>¿Qué te trae por aquí?</h3><ul className="cdm-motivos">{MOTIVOS.map(([id, nombre, texto]) => <li key={id}><button type="button" onClick={() => elegir(id)}><span>{nombre}{' '}<small>{texto}</small></span><svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M5 12h14M13 6l6 6-6 6" /></svg></button></li>)}</ul></>}
        <div id="aportes" className={categoria === 'aporte' ? 'cdm-aportes cdm-aportes--activo' : 'cdm-aportes'}>
          {!categoria && <><h3>Un aporte, un encuentro posible</h3><p>Puedes acompañar «Libertad y Paz» o la labor de la fundación. Coordinaremos contigo la forma de participar.</p><button className="cdm-carta-link" type="button" onClick={() => elegir('aporte')}>Quiero aportar <span aria-hidden="true">↗</span></button></>}
          {categoria && <>
            {estado !== 'enviado' && <>
              <ol className="cdm-form__pasos" aria-label="Etapas de la conversación">{['Tu propuesta', 'Tus datos', 'Revisar y enviar'].map((nombre, indice) => <li key={nombre} aria-current={paso === indice + 1 ? 'step' : undefined}><span>{indice + 1}</span>{nombre}</li>)}</ol>
              <button className="cdm-form__atras" type="button" disabled={estado === 'enviando'} onClick={() => paso === 1 ? volver() : ir(paso - 1)}>{paso === 1 ? '← Cambiar motivo' : '← Atrás'}</button>
            </>}
            <h3 ref={titulo} tabIndex={-1}>{estado === 'enviado' ? 'Gracias por abrir esta conversación' : ['Tu propuesta', 'Tus datos', 'Revisar y enviar'][paso - 1]}</h3>
            {estado === 'enviado' ? <div className="cdm-form__exito" role="status"><p>Recibimos tu solicitud. El equipo de la fundación podrá contactarte con los datos que compartiste.</p><button className="cdm-carta-link" type="button" onClick={() => { setDatos(INICIAL); solicitud.current = null; volver(); }}>Iniciar otra conversación</button></div> : <form className="cdm-form" onSubmit={paso < 3 ? continuar : enviar} noValidate aria-busy={estado === 'enviando'}>
              <p className="cdm-form__motivo">{MOTIVOS.find(([id]) => id === categoria)[1]}</p>
              {paso < 3 && <p>Los campos sin la indicación «opcional» son obligatorios.</p>}
              {paso === 1 && <>
                {categoria === 'aporte' && <fieldset className="cdm-form__proyectos"><legend>¿Qué te gustaría acompañar?</legend>{[['libertad-y-paz', 'La obra Libertad y Paz'], ['fundacion', 'La labor de la fundación']].map(([id, nombre]) => <label key={id}><input type="radio" name="project" value={id} checked={datos.project === id} onChange={cambiar} />{nombre}</label>)}<p className="cdm-nota">Este formulario no realiza pagos. Te contactaremos para coordinar tu aporte.</p></fieldset>}
                <fieldset className="cdm-form__campos"><legend className="cdm-form__oculto">Tu propuesta y su contexto</legend>
                  {campo('message', categoria === 'evento' ? 'Cuéntanos tu idea de evento' : categoria === 'aporte' ? 'Cuéntanos cómo te gustaría aportar' : 'Tu propuesta o consulta')}
                  {['embajada', 'evento', 'otro'].includes(categoria) && campo('organization', categoria === 'embajada' ? 'Embajada o delegación' : 'Organización', 'text', true)}
                  {categoria === 'embajada' && campo('country', 'País representado', 'text', true)}
                  {categoria === 'artista' && <>{campo('discipline', 'Disciplina artística', 'text', true)}{campo('portfolio', 'Enlace a tu trabajo', 'url', true)}</>}
                </fieldset>
              </>}
              {paso === 2 && <fieldset className="cdm-form__campos"><legend className="cdm-form__oculto">Tus datos de contacto</legend>{campo('name', 'Nombre completo')}{campo('email', 'Correo electrónico', 'email')}{campo('phone', 'Número de teléfono con código de país', 'tel')}</fieldset>}
              {paso === 3 && <>
                <div className="cdm-form__revision">
                  <div><h4>Tu propuesta</h4><button type="button" onClick={() => ir(1)} disabled={estado === 'enviando'}>Editar propuesta</button></div>
                  <dl><dt>Motivo</dt><dd>{MOTIVOS.find(([id]) => id === categoria)[1]}</dd>{categoria === 'aporte' && <><dt>Proyecto</dt><dd>{datos.project === 'fundacion' ? 'La labor de la fundación' : 'Libertad y Paz'}</dd></>}<dt>Mensaje</dt><dd>{datos.message}</dd>
                  {['embajada', 'evento', 'otro'].includes(categoria) && datos.organization && <><dt>Organización</dt><dd>{datos.organization}</dd></>}
                  {categoria === 'embajada' && datos.country && <><dt>País</dt><dd>{datos.country}</dd></>}
                  {categoria === 'artista' && datos.discipline && <><dt>Disciplina</dt><dd>{datos.discipline}</dd></>}
                  {categoria === 'artista' && datos.portfolio && <><dt>Trabajo artístico</dt><dd>{datos.portfolio}</dd></>}</dl>
                  <div><h4>Tus datos</h4><button type="button" onClick={() => ir(2)} disabled={estado === 'enviando'}>Editar datos</button></div><dl><dt>Nombre</dt><dd>{datos.name}</dd><dt>Correo</dt><dd>{datos.email}</dd><dt>Teléfono</dt><dd>{datos.phone}</dd></dl>
                </div>
                {categoria === 'aporte' && <p className="cdm-nota">Enviar esta solicitud no realiza ningún pago.</p>}
                <label className="cdm-form__consent"><input type="checkbox" name="consent" checked={datos.consent} onChange={cambiar} required disabled={estado === 'enviando'} aria-invalid={!!errores.consent} aria-describedby={errores.consent ? 'cdm-error-consent' : undefined} /><span>Autorizo a la Fundación Ciudadanos del Mundo a usar estos datos para gestionar y responder a mi solicitud. <a href="#cdm-privacidad">Información de privacidad</a>.</span></label>{errores.consent && <p className="cdm-form__error" id="cdm-error-consent">{errores.consent}</p>}
              </>}
              <div className="cdm-form__trampa" aria-hidden="true"><label htmlFor="cdm-website">Sitio web de control</label><input id="cdm-website" name="website" tabIndex={-1} autoComplete="off" value={datos.website} onChange={cambiar} /></div>
              {Object.keys(errores).some((key) => errores[key]) && <p className="cdm-form__error" role="alert">Revisa los campos señalados para continuar.</p>}
              {fallo && <div><p className="cdm-form__error" role="alert">{fallo}</p><p className="cdm-form__rescate">También puedes <a href={`mailto:${FUNDACION.email}`}>escribir por correo</a> o <a href="https://wa.me/584143001727" target="_blank" rel="noopener noreferrer">contactarnos por WhatsApp</a>.</p></div>}
              <button className="cdm-button" type="submit" disabled={estado === 'enviando'}>{paso < 3 ? 'Continuar' : estado === 'enviando' ? 'Enviando solicitud…' : fallo ? 'Reintentar envío' : 'Enviar solicitud'}</button>
            </form>}

          </>}
        </div>
      </div>
    </div>
  </section>;
}
