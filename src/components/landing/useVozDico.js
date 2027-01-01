import { useCallback, useLayoutEffect, useRef, useState } from 'react';

function reconocimientoDisponible() {
  return typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
}

export default function useVozDico({ activo, onFrase, ocupado, hablando }) {
  const [sesion, setSesion] = useState(false);
  const [captura, setCaptura] = useState('inactivo');
  const [silenciado, setSilenciado] = useState(false);
  const enviar = useRef(onFrase);
  const dejarMargen = useRef(false);
  const disponible = Boolean(reconocimientoDisponible());

  useLayoutEffect(() => { enviar.current = onFrase; }, [onFrase]);

  const detener = useCallback(() => {
    setSesion(false);
    setCaptura('inactivo');
    setSilenciado(false);
    dejarMargen.current = false;
  }, []);

  const iniciar = useCallback(() => {
    if (!activo || !disponible || sesion) return;
    setCaptura('iniciando');
    setSilenciado(false);
    setSesion(true);
  }, [activo, disponible, sesion]);

  const alternarMicro = useCallback(() => {
    if (sesion) setSilenciado(anterior => !anterior);
  }, [sesion]);

  if (!activo && (sesion || captura !== 'inactivo' || silenciado)) {
    setSesion(false);
    setCaptura('inactivo');
    setSilenciado(false);
  }

  useLayoutEffect(() => {
    if (!activo || !sesion) {
      dejarMargen.current = false;
      return undefined;
    }
    if (hablando || ocupado) {
      dejarMargen.current = true;
      return undefined;
    }
    if (silenciado) return undefined;

    const Reconocimiento = reconocimientoDisponible();
    let micro;
    let terminado = false;
    let espera;
    function fallo(estado) {
      if (terminado) return;
      terminado = true;
      setCaptura(estado);
      setSesion(false);
    }
    function escuchar() {
      try {
        micro = new Reconocimiento();
        micro.lang = 'es-VE';
        micro.continuous = false;
        micro.interimResults = false;
        micro.onstart = () => { if (!terminado) setCaptura('escuchando'); };
        micro.onerror = evento => fallo(['not-allowed', 'service-not-allowed'].includes(evento.error) ? 'denegado' : 'error');
        // Un fin espontáneo sin dictado deja al visitante reintentar con un clic.
        micro.onend = () => fallo('inactivo');
        micro.onresult = evento => {
          if (terminado) return;
          const texto = Array.from(evento.results).slice(evento.resultIndex || 0)
            .filter(resultado => resultado.isFinal).map(resultado => resultado[0].transcript).join(' ')
            .trim().slice(0, 240);
          if (!texto) return;
          terminado = true;
          micro.stop();
          setCaptura('pensando');
          enviar.current(texto);
        };
        micro.start();
      } catch (error) {
        fallo(error?.name === 'NotAllowedError' ? 'denegado' : 'error');
      }
    }
    if (dejarMargen.current) {
      // Deja apagarse el altavoz antes de abrir otra vez el micrófono.
      espera = setTimeout(escuchar, 260);
    } else escuchar();
    return () => {
      terminado = true;
      clearTimeout(espera);
      if (micro) {
        micro.onstart = micro.onresult = micro.onend = micro.onerror = null;
        micro.abort();
      }
    };
  }, [activo, sesion, ocupado, hablando, silenciado]);

  const estado = sesion && activo
    ? (hablando ? 'hablando' : ocupado ? 'pensando' : silenciado ? 'escuchando' : captura)
    : captura;
  return { estado, iniciar, detener, alternarMicro, silenciado, disponible };
}
