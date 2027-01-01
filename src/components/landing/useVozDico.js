import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { abrirVozDico, vozDisponible } from './vozDicoSocket';

export default function useVozDico({ activo, onFrase, onRespuesta }) {
  const [estado, setEstado] = useState('inactivo');
  const [silenciado, setSilenciado] = useState(false);
  const actual = useRef(null);
  const eventos = useRef({ onFrase, onRespuesta });
  const disponible = vozDisponible();

  useLayoutEffect(() => { eventos.current = { onFrase, onRespuesta }; }, [onFrase, onRespuesta]);

  const detener = useCallback(() => {
    const sesion = actual.current;
    actual.current = null;
    sesion?.control.abort();
    setEstado('inactivo');
    setSilenciado(false);
  }, []);

  useLayoutEffect(() => {
    return () => {
      const sesion = actual.current;
      actual.current = null;
      sesion?.control.abort();
    };
  }, [activo]);

  const iniciar = useCallback(() => {
    if (!activo || !disponible || actual.current) return;
    const sesion = { control: new AbortController(), silenciado: false };
    actual.current = sesion;
    setEstado('iniciando');
    setSilenciado(false);
    function terminar(resultado) {
      if (actual.current !== sesion) return;
      actual.current = null;
      setSilenciado(false);
      setEstado(resultado);
    }
    try {
      sesion.voz = abrirVozDico({
        signal: sesion.control.signal,
        onEstado: setEstado,
        onFrase: texto => eventos.current.onFrase?.(texto),
        onRespuesta: texto => eventos.current.onRespuesta?.(texto),
        onFin: terminar,
      });
    } catch { terminar('error'); }
  }, [activo, disponible]);

  const alternarMicro = useCallback(() => {
    const sesion = actual.current;
    if (!sesion?.voz) return;
    sesion.silenciado = !sesion.silenciado;
    sesion.voz.silenciar(sesion.silenciado);
    setSilenciado(sesion.silenciado);
  }, []);

  if (!activo && (estado !== 'inactivo' || silenciado)) {
    setEstado('inactivo');
    setSilenciado(false);
  }

  return { estado, iniciar, detener, alternarMicro, silenciado, disponible };
}
