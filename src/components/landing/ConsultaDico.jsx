import { useEffect, useRef, useState } from 'react';
import { buscarPreguntas, PREGUNTAS_DICO } from '../../lib/preguntasPlataforma';
import { WHATSAPP_URL } from '../../lib/contactoPlataforma';
import '../../styles/consulta-dico.css';

const sugerencias = ['precio', 'rubro', 'diagnostico'].map(id => PREGUNTAS_DICO.find(p => p.id === id));

export default function ConsultaDico({ onClose, onDiagnostico }) {
  const [texto, setTexto] = useState('');
  const [consulta, setConsulta] = useState(null);
  const cerrar = useRef(null);
  const cuerpo = useRef(null);
  const respuesta = consulta?.resultado;

  useEffect(() => {
    cerrar.current.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    function teclado(evento) {
      if (evento.key === 'Escape' && !evento.isComposing) onClose();
    }
    document.addEventListener('keydown', teclado);
    return () => document.removeEventListener('keydown', teclado);
  }, [onClose]);

  function mostrar(siguiente) {
    setConsulta(siguiente);
    setTexto('');
    cuerpo.current.scrollTop = 0;
    cuerpo.current.focus({ preventScroll: true });
  }

  function enviar(evento) {
    evento.preventDefault();
    const pregunta = texto.trim();
    if (pregunta) mostrar({ pregunta, resultado: buscarPreguntas(pregunta)[0] });
  }

  return (
    <section id="consulta-dico" className="consulta-dico dico-light" role="dialog" aria-labelledby="consulta-titulo">
      <header>
        <h2 id="consulta-titulo">Preguntale a Dico</h2>
        <button type="button" ref={cerrar} onClick={onClose} aria-label="Cerrar consulta">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" /></svg>
        </button>
      </header>
      <div className="consulta-cuerpo" ref={cuerpo} tabIndex={-1} aria-live="polite" aria-atomic="true">
        {consulta ? (
          <>
            <p className="consulta-pregunta">{consulta.pregunta}</p>
            <p>{respuesta?.respuesta ?? 'No encontré esa respuesta. Si querés, podés consultarle al equipo por WhatsApp.'}</p>
            {!respuesta && <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">Hablar por WhatsApp ↗</a>}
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
        <input type="text" aria-label="Tu pregunta" placeholder="Escribí tu pregunta" maxLength={240}
          value={texto} onChange={evento => setTexto(evento.target.value)} />
        <button type="submit" aria-label="Enviar pregunta" disabled={!texto.trim()}>
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 17V3m-6 6 6-6 6 6" /></svg>
        </button>
      </form>
    </section>
  );
}
