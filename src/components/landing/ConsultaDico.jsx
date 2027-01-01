import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { buscarPreguntas, PREGUNTAS_DICO } from '../../lib/preguntasPlataforma';
import { WHATSAPP_URL } from '../../lib/contactoPlataforma';
import '../../styles/consulta-dico.css';

const sugerencias = ['precio', 'rubro', 'diagnostico'].map(id => PREGUNTAS_DICO.find(p => p.id === id));

export default function ConsultaDico({ onClose, onDiagnostico }) {
  const [texto, setTexto] = useState('');
  const [historial, setHistorial] = useState([]);
  const [pendiente, setPendiente] = useState('');
  const peticion = useRef(null);
  const cerrar = useRef(null);
  const cuerpo = useRef(null);
  const respuesta = historial.at(-1)?.resultado;

  useEffect(() => {
    cerrar.current.focus({ preventScroll: true });
    return () => {
      peticion.current?.abort();
      peticion.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    const lista = cuerpo.current;
    lista.scrollTop = lista.querySelector('.consulta-turno:last-of-type')?.offsetTop ?? 0;
  }, [historial, pendiente]);

  useEffect(() => {
    function teclado(evento) {
      if (evento.key === 'Escape' && !evento.isComposing) onClose();
    }
    document.addEventListener('keydown', teclado);
    return () => document.removeEventListener('keydown', teclado);
  }, [onClose]);

  function mostrar(turno) {
    setHistorial(turno ? [turno] : []);
    setTexto('');
    cuerpo.current.scrollTop = 0;
    cuerpo.current.focus({ preventScroll: true });
  }

  async function enviar(evento) {
    evento.preventDefault();
    const pregunta = texto.trim();
    if (!pregunta || peticion.current) return;
    const anteriores = historial.slice(-3);
    const mensajes = anteriores.filter(t => t.resultado).flatMap(t => [
      { role: 'user', content: t.pregunta },
      { role: 'assistant', content: t.resultado.respuesta },
    ]);
    mensajes.push({ role: 'user', content: pregunta });
    const solicitud = new AbortController();
    peticion.current = solicitud;
    const limite = setTimeout(() => solicitud.abort(), 16000);
    setPendiente(pregunta);
    setTexto('');
    let turno;
    try {
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/consulta-dico`, {
        method: 'POST', credentials: 'omit', signal: solicitud.signal,
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mensajes }),
      });
      if (!res.ok) throw new Error('Consulta no disponible');
      const datos = await res.json();
      if (typeof datos?.respuesta !== 'string' || !datos.respuesta.trim() || datos.respuesta.length > 1100) {
        throw new Error('Respuesta inválida');
      }
      turno = { pregunta, resultado: { respuesta: datos.respuesta.trim() } };
    } catch {
      turno = { pregunta, resultado: buscarPreguntas(pregunta)[0], local: true };
    } finally {
      clearTimeout(limite);
    }
    if (peticion.current !== solicitud) return;
    peticion.current = null;
    setHistorial([...anteriores, turno]);
    setPendiente('');
  }

  return (
    <section id="consulta-dico" className="consulta-dico dico-light" role="dialog" aria-labelledby="consulta-titulo">
      <header>
        <h2 id="consulta-titulo">Preguntale a Dico</h2>
        <button type="button" ref={cerrar} onClick={onClose} aria-label="Cerrar consulta">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" /></svg>
        </button>
      </header>
      <div className="consulta-cuerpo" ref={cuerpo} tabIndex={0} role="region" aria-label="Conversación con Dico" aria-live="polite">
        {historial.map(({ pregunta, resultado, local }, indice) => (
          <div key={indice} className="consulta-turno">
            <p className="consulta-pregunta">{pregunta}</p>
            {local && <p className="consulta-nota">La IA no está disponible.{resultado && ' Esto dicen las preguntas frecuentes.'}</p>}
            <p>{resultado?.respuesta ?? 'Podés consultarle al equipo por WhatsApp.'}</p>
          </div>
        ))}
        {pendiente ? (
          <div className="consulta-turno">
            <p className="consulta-pregunta">{pendiente}</p>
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
            <p>¿Qué querés saber sobre Dico?</p>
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
      <form onSubmit={enviar}>
        <input type="text" aria-label="Tu pregunta" aria-describedby="consulta-aviso" autoComplete="off" placeholder="Escribí tu pregunta" maxLength={240}
          value={texto} onChange={evento => setTexto(evento.target.value)} />
        <button type="submit" aria-label="Enviar pregunta" disabled={!!pendiente || !texto.trim()}>
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 17V3m-6 6 6-6 6 6" /></svg>
        </button>
      </form>
      <p id="consulta-aviso" className="consulta-nota">Chat con IA. Evitá compartir datos privados.</p>
    </section>
  );
}
