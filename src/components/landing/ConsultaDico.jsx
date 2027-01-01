import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { buscarPreguntas, PREGUNTAS_DICO } from '../../lib/preguntasPlataforma';
import { WHATSAPP_URL } from '../../lib/contactoPlataforma';
import useVozDico from './useVozDico';
import '../../styles/consulta-dico.css';

const sugerencias = ['precio', 'rubro', 'diagnostico'].map(id => PREGUNTAS_DICO.find(p => p.id === id));
const saludo = '¡Hola! Soy Dico. Cuéntame, ¿qué tipo de negocio tienes? ¿Qué quieres resolver hoy?';

const iconos = {
  audio: 'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0Zm-4 6v1a7 7 0 0 0 14 0v-1M12 19v3M9 22h6',
  chat: 'M20 16a2 2 0 0 1-2 2H9l-5 3V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2ZM8 9h8M8 13h5',
  minimizar: 'M5 12h14',
  cerrar: 'm5 5 14 14M19 5 5 19',
  colgar: 'M2 15v-2c0-5 20-5 20 0v2q0 2-2 2l-4-1v-3a12 12 0 0 0-8 0v3l-4 1q-2 0-2-2Z',
};
function Icono({ nombre }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={iconos[nombre]} /></svg>;
}

const estados = {
  inactivo: 'Toca a Dico para empezar.',
  iniciando: 'Conectando el micrófono…',
  escuchando: 'Te escucho.',
  pensando: 'Estoy preparando tu respuesta…',
  hablando: 'Dico está hablando…',
  denegado: 'Permite el acceso al micrófono o escribe en Chat.',
  sindispositivo: 'No encuentro un micrófono. Conecta uno o escribe en Chat.',
  error: 'No pude escucharte. Inténtalo de nuevo o escribe en Chat.',
};

export default function ConsultaDico({ onClose, onMinimize, minimizada, onDiagnostico, personaje }) {
  const [modo, setModo] = useState(personaje ? 'audio' : 'chat');
  const [texto, setTexto] = useState('');
  const [historial, setHistorial] = useState([]);
  const [pendiente, setPendiente] = useState('');
  const [voz, setVoz] = useState(false);
  const [sinAudio, setSinAudio] = useState(false);
  const audio = useRef(null);
  const clip = useRef(null);
  const sesionVoz = useRef(0);
  const peticion = useRef(null);
  const cerrar = useRef(null);
  const hablar = useRef(null);
  const cuerpo = useRef(null);
  const respuesta = historial.at(-1)?.resultado;
  const { estado, iniciar, detener, alternarMicro, silenciado, disponible } = useVozDico({
    activo: !minimizada && modo === 'audio',
    onFrase: pregunta => {
      const llamada = sesionVoz.current;
      setHistorial(prev => [...prev, { pregunta, llamada }]);
    },
    onRespuesta: respuesta => {
      const llamada = sesionVoz.current;
      setHistorial(prev => {
        const ultimo = prev.at(-1);
        const resultado = { respuesta };
        if (ultimo?.llamada === llamada && !ultimo.resultado) {
          return [...prev.slice(0, -1), { ...ultimo, resultado }];
        }
        return [...prev, { resultado }];
      });
    },
  });
  const enLlamada = ['iniciando', 'escuchando', 'pensando', 'hablando'].includes(estado);
  const estadoVisible = !disponible ? 'El micrófono no está disponible en este navegador. Puedes escribir en Chat.'
    : silenciado && estado === 'escuchando' ? 'Micrófono silenciado.' : estados[estado];

  function silenciar() {
    sesionVoz.current++;
    audio.current?.pause();
    if (clip.current) URL.revokeObjectURL(clip.current);
    clip.current = null;
  }

  function seguirPorTexto() {
    silenciar();
    setVoz(false);
    setSinAudio(true);
    detener();
    setModo('chat');
  }

  async function reproducir(src, base64) {
    const sesion = sesionVoz.current;
    try {
      audio.current ??= new Audio();
      if (base64) {
        const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
        clip.current = URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' }));
      }
      audio.current.src = clip.current ?? src;
      await audio.current.play();
    } catch {
      if (sesion === sesionVoz.current) seguirPorTexto();
    }
  }

  function alternarVoz() {
    silenciar();
    setSinAudio(false);
    setVoz(!voz);
    if (!voz && !historial.length && !pendiente) reproducir('/brand/dico/voz/pipo.mp3');
  }

  useEffect(() => () => {
    silenciar();
    peticion.current?.abort();
    peticion.current = null;
  }, []);

  function colgar(volver = false) {
    silenciar();
    detener();
    setVoz(false);
    if (volver) requestAnimationFrame(() => hablar.current?.focus({ preventScroll: true }));
  }

  function cambiarModo(siguiente) {
    if (modo === siguiente) return;
    colgar();
    setSinAudio(false);
    setModo(siguiente);
  }

  function moverPestana(evento) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(evento.key)) return;
    evento.preventDefault();
    const siguiente = evento.key === 'Home' ? 'audio' : evento.key === 'End' ? 'chat' : modo === 'audio' ? 'chat' : 'audio';
    cambiarModo(siguiente);
    document.getElementById('consulta-tab-' + siguiente).focus();
  }

  useLayoutEffect(() => {
    if (!minimizada) cerrar.current.focus({ preventScroll: true });
  }, [minimizada]);

  useLayoutEffect(() => {
    const lista = cuerpo.current;
    lista.scrollTop = lista.querySelector('.consulta-turno:last-of-type')?.offsetTop ?? 0;
  }, [historial, pendiente, modo, minimizada]);

  useEffect(() => {
    if (minimizada) return undefined;
    function teclado(evento) {
      if (evento.key === 'Escape' && !evento.isComposing) {
        silenciar();
        detener();
        setVoz(false);
        (onMinimize || onClose)();
      }
    }
    document.addEventListener('keydown', teclado);
    return () => document.removeEventListener('keydown', teclado);
  }, [minimizada, onClose, onMinimize, detener]);

  function mostrar(turno) {
    silenciar();
    setSinAudio(false);
    if (voz && turno) reproducir('/brand/dico/voz/' + turno.resultado.id + '.mp3');
    setHistorial(turno ? [turno] : []);
    setTexto('');
    cuerpo.current.scrollTop = 0;
    cuerpo.current.focus({ preventScroll: true });
  }

  async function consultar(frase, conVoz) {
    const pregunta = frase.trim().slice(0, 240);
    if (!pregunta || peticion.current) return;
    silenciar();
    setSinAudio(false);
    const sesion = sesionVoz.current;
    const anteriores = historial.slice(-3);
    const mensajes = anteriores.filter(t => t.pregunta && t.resultado).flatMap(t => [
      { role: 'user', content: t.pregunta.slice(0, 240) },
      { role: 'assistant', content: t.resultado.respuesta.slice(0, 1100) },
    ]);
    mensajes.push({ role: 'user', content: pregunta });
    const solicitud = new AbortController();
    peticion.current = solicitud;
    const limite = setTimeout(() => solicitud.abort(), conVoz ? 26000 : 16000);
    setPendiente(pregunta);
    setTexto('');
    let turno;
    let sonido;
    try {
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/consulta-dico`, {
        method: 'POST', credentials: 'omit', signal: solicitud.signal,
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(conVoz ? { mensajes, voz: true } : { mensajes }),
      });
      if (!res.ok) throw new Error('Consulta no disponible');
      const datos = await res.json();
      if (typeof datos?.respuesta !== 'string' || !datos.respuesta.trim() || datos.respuesta.length > 1100) {
        throw new Error('Respuesta inválida');
      }
      sonido = datos.audioBase64;
      turno = { pregunta, resultado: { respuesta: datos.respuesta.trim() } };
    } catch {
      turno = { pregunta, resultado: buscarPreguntas(pregunta)[0], local: true };
    } finally {
      clearTimeout(limite);
    }
    if (peticion.current !== solicitud) return;
    peticion.current = null;
    setHistorial(prev => [...prev.slice(-3), turno]);
    setPendiente('');
    if (conVoz && sesion === sesionVoz.current) {
      if (typeof sonido === 'string' && sonido) reproducir(null, sonido);
      else seguirPorTexto();
    }
  }

  return (
    <section id="consulta-dico" className="consulta-dico dico-light" role="dialog" aria-label="Pregúntale a Dico" hidden={minimizada}>
      <header>
        <div className="consulta-firma">
          <img alt="" width="36" height="36" src="/brand/dico/dico-2d-neutral.png" />
          <div><h2>Dico</h2><p>Grupo Divianco</p></div>
        </div>
        {modo === 'chat' && <button type="button" aria-label="Voz de Dico" aria-pressed={voz} title="Voz de Dico" onClick={alternarVoz}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 9h4l5-4v14l-5-4H3Z" />
            <path d={voz ? 'M16 8a6 6 0 0 1 0 8 M19 5a10 10 0 0 1 0 14' : 'm16 9 6 6m0-6-6 6'} />
          </svg>
        </button>}
        {onMinimize && <button type="button" aria-label="Minimizar conversación" onClick={() => { colgar(); onMinimize(); }}>
          <Icono nombre="minimizar" />
        </button>}
        <button type="button" ref={cerrar} onClick={() => { colgar(); onClose(); }} aria-label="Cerrar consulta">
          <Icono nombre="cerrar" />
        </button>
      </header>
      <div className="consulta-tabs" role="tablist" aria-label="Modo de conversación">
        {['audio', 'chat'].map(tab => (
          <button key={tab} type="button" role="tab" id={'consulta-tab-' + tab}
            aria-controls={'consulta-' + tab} aria-selected={modo === tab} tabIndex={modo === tab ? 0 : -1}
            onClick={() => cambiarModo(tab)} onKeyDown={moverPestana}>
            <Icono nombre={tab} />{tab === 'audio' ? 'Audio' : 'Chat'}
          </button>
        ))}
      </div>
      <div id="consulta-audio" role="tabpanel" aria-labelledby="consulta-tab-audio" hidden={modo !== 'audio'}>
        <button ref={hablar} type="button" className="consulta-hablar" aria-label="Hablar con Dico"
          disabled={!disponible || enLlamada} onClick={() => { silenciar(); iniciar(); }}>
          <span className="consulta-personaje" aria-hidden="true">
            {!minimizada && modo === 'audio' && personaje}
          </span>
          {!enLlamada && disponible && <span>Hablar con Dico</span>}
        </button>
        <p role="status">{estadoVisible}</p>
        {enLlamada && (
          <div className="consulta-controles">
            <button type="button" aria-label="Silenciar micrófono" aria-pressed={silenciado} onClick={alternarMicro}>
              <Icono nombre="audio" />{silenciado ? 'Activar' : 'Silenciar'}
            </button>
            <button className="consulta-colgar" type="button" onClick={() => colgar(true)}>
              <Icono nombre="colgar" />Colgar
            </button>
          </div>
        )}
        {(!disponible || ['sindispositivo', 'denegado', 'error'].includes(estado)) && <button type="button" className="consulta-escribir" onClick={() => cambiarModo('chat')}>Abrir chat</button>}
      </div>
      <div id="consulta-chat" role="tabpanel" aria-labelledby="consulta-tab-chat" hidden={modo !== 'chat'}>
      <div className="consulta-cuerpo" ref={cuerpo} tabIndex={0} role="region" aria-label="Conversación con Dico" aria-live="polite">
        {historial.map(({ pregunta, resultado, local }, indice) => (
          <div key={indice} className="consulta-turno">
            {pregunta && <div className="consulta-pregunta"><strong>Tú</strong><p>{pregunta}</p></div>}
            {(resultado || local) && <div className="consulta-respuesta"><strong>Dico</strong>
            {local && <p className="consulta-nota">La IA no está disponible.{resultado && ' Esto dicen las preguntas frecuentes.'}</p>}
            <p>{resultado?.respuesta ?? 'Puedes consultarle al equipo por WhatsApp.'}</p>
            </div>}
          </div>
        ))}
        {pendiente ? (
          <div className="consulta-turno">
            <div className="consulta-pregunta"><strong>Tú</strong><p>{pendiente}</p></div>
            <p role="status">Dico está escribiendo…</p>
          </div>
        ) : historial.length ? (
          <>
            {!respuesta?.enlace && <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">Hablar por WhatsApp ↗</a>}
            {respuesta?.enlace === 'precios' && <a href="#precios" onClick={onClose}>Comparar planes</a>}
            {respuesta?.enlace === 'rubros' && <a href="#rubros" onClick={onClose}>Ver los rubros</a>}
            {respuesta?.enlace === 'diagnostico' && (
              <button type="button" onClick={evento => { onClose(); onDiagnostico(evento); }}>Empezar mi diagnóstico</button>
            )}
            <button type="button" className="consulta-volver" onClick={() => mostrar(null)}>Ver otras preguntas</button>
          </>
        ) : (
          <>
            <p>{voz ? saludo : '¿Qué quieres saber sobre Dico?'}</p>
            {sugerencias.map(p => {
              const pregunta = p.id === 'rubro' ? '¿Sirve para mi rubro?' : p.pregunta;
              return (
                <button key={p.id} type="button" onClick={() => mostrar({ pregunta, resultado: p })}>
                  {pregunta}
                  <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h14m-6-6 6 6-6 6" /></svg>
                </button>
              );
            })}
          </>
        )}
      </div>
      <form onSubmit={evento => { evento.preventDefault(); consultar(texto, voz); }}>
        <input type="text" aria-label="Tu pregunta" aria-describedby="consulta-aviso" autoComplete="off" placeholder="Escribe tu pregunta" maxLength={240}
          value={texto} onChange={evento => setTexto(evento.target.value)} />
        <button type="submit" aria-label="Enviar pregunta" disabled={!!pendiente || !texto.trim()}>
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 17V3m-6 6 6-6 6 6" /></svg>
        </button>
      </form>
      </div>
      <p id="consulta-aviso" className="consulta-nota">
        {sinAudio && <span role="status">Voz no disponible. Seguimos por texto. </span>}
        {modo === 'audio' ? 'Audio' : 'Chat'} con IA. Evita compartir datos privados.
      </p>
    </section>
  );
}
