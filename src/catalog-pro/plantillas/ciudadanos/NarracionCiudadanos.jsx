import { useEffect, useRef, useState } from 'react';

const tiempo = (segundos) => {
  const valor = Math.max(0, Math.floor(Number.isFinite(segundos) ? segundos : 0));
  return `${Math.floor(valor / 60)}:${String(valor % 60).padStart(2, '0')}`;
};

export default function NarracionCiudadanos({ narracion }) {
  const audio = useRef(null);
  const [reproduciendo, setReproduciendo] = useState(false);
  const [posicion, setPosicion] = useState(0);
  const [duracion, setDuracion] = useState(narracion.duracion);
  const [error, setError] = useState('');
  const tituloId = `cdm-narracion-${narracion.id}`;
  useEffect(() => {
    const elemento = audio.current;
    const otraNarracion = (event) => {
      if (event.target !== elemento && event.target.matches?.('audio[data-cdm-narracion]')) elemento.pause();
    };
    document.addEventListener('play', otraNarracion, true);
    return () => { document.removeEventListener('play', otraNarracion, true); elemento.pause(); };
  }, []);
  const alternar = async () => {
    const elemento = audio.current;
    if (!elemento.paused) { elemento.pause(); return; }
    setError('');
    try { await elemento.play(); } catch {
      setReproduciendo(false);
      setError('No pudimos reproducir esta narración. Puedes intentarlo de nuevo o leer la transcripción.');
    }
  };
  const avanzar = (event) => {
    const valor = Number(event.target.value);
    try { audio.current.currentTime = valor; setPosicion(valor); } catch {
      setError('Reproduce la narración para cambiar la posición, o lee la transcripción.');
    }
  };
  return <div className="cdm-narracion" role="group" aria-labelledby={tituloId}>
    <div className="cdm-narracion__controles">
      <button className="cdm-narracion__play" type="button" onClick={alternar} aria-label={`${reproduciendo ? 'Pausar' : 'Reproducir'} ${narracion.titulo}`} aria-pressed={reproduciendo}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">{reproduciendo ? <><path d="M6 4h4v16H6z" /><path d="M14 4h4v16h-4z" /></> : <path d="m7 4 13 8-13 8z" />}</svg>
      </button>
      <div className="cdm-narracion__pista"><p className="cdm-narracion__titulo" id={tituloId}>{narracion.titulo}</p><label className="cdm-narracion__etiqueta" htmlFor={`${tituloId}-posicion`}>Posición de {narracion.titulo}</label><input id={`${tituloId}-posicion`} type="range" min="0" max={duracion} step="0.1" value={Math.min(posicion, duracion)} onChange={avanzar} aria-valuetext={`${tiempo(posicion)} de ${tiempo(duracion)}`} /><span className="cdm-narracion__tiempo" aria-live="off">{tiempo(posicion)} / {tiempo(duracion)}</span></div>
    </div>
    <audio ref={audio} src={narracion.src} preload="none" data-cdm-narracion onPlay={() => setReproduciendo(true)} onPause={() => setReproduciendo(false)} onEnded={() => setReproduciendo(false)} onTimeUpdate={() => setPosicion(audio.current.currentTime)} onLoadedMetadata={() => { if (Number.isFinite(audio.current.duration) && audio.current.duration > 0) setDuracion(audio.current.duration); }} onError={() => { setReproduciendo(false); setError('No pudimos cargar esta narración. Puedes leer la transcripción.'); }} />
    <p className="cdm-narracion__aviso">Narración recreada con voz autorizada de Milagro.</p>
    {error && <p className="cdm-narracion__error" role="alert">{error}</p>}
    <details className="cdm-narracion__transcripcion"><summary>Leer transcripción</summary><p>Recreación editorial autorizada; no es una grabación histórica.</p><p>{narracion.transcripcion}</p></details>
  </div>;
}
