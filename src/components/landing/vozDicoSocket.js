// La tarjeta pública se conecta directamente al agente de la web. El juego usa su propio audio.
const AGENTE = 'agent_7501mb9m4rqmfs2tf0v35h3d29vj';
const URL_AGENTE = 'wss://api.elevenlabs.io/v1/convai/conversation?agent_id=' + AGENTE;

function frecuencia(formato) {
  const hz = Number(/^pcm_(\d{4,5})$/.exec(formato)?.[1]);
  if (!(hz >= 8000 && hz <= 96000)) throw new Error('Formato de audio incompatible');
  return hz;
}

// Promedia PCM mono conservando la fracción pendiente entre bloques de captura.
function codificador(entrada, salida) {
  let peso = 0, suma = 0;
  return (muestras, silencio) => {
    const bytes = new Uint8Array(2 * Math.ceil(muestras.length * salida / entrada + 1));
    const pcm = new DataView(bytes.buffer);
    let usados = 0;
    for (const original of muestras) {
      const muestra = silencio ? 0 : original;
      let resto = salida;
      while (peso + resto >= entrada) {
        const toma = entrada - peso;
        const valor = Math.max(-1, Math.min(1, (suma + muestra * toma) / entrada));
        pcm.setInt16(usados, Math.round(valor * (valor < 0 ? 32768 : 32767)), true);
        usados += 2;
        resto -= toma;
        peso = suma = 0;
      }
      peso += resto;
      suma += muestra * resto;
    }
    return btoa(String.fromCharCode(...bytes.subarray(0, usados)));
  };
}

export function vozDisponible() {
  return Boolean(typeof window !== 'undefined' && window.navigator.mediaDevices?.getUserMedia &&
    (window.AudioContext || window.webkitAudioContext) && window.WebSocket);
}

export function abrirVozDico({ signal, onEstado, onFrase, onRespuesta, onFin }) {
  const Audio = window.AudioContext || window.webkitAudioContext;
  const contexto = new Audio();
  let socket, micro, entrada, procesador, frecuenciaSalida;
  let proximoAudio = 0, margenEco = 0, silenciado = false, cerrado = false, conectado = false;
  const fuentes = new Set();
  const espera = setTimeout(() => cerrar('error'), 30000);

  function cortarAudio() {
    for (const fuente of fuentes) {
      fuente.onended = null;
      fuente.stop();
      fuente.disconnect();
    }
    fuentes.clear();
    proximoAudio = 0;
  }

  function cancelar() { cerrar('inactivo'); }
  function microPerdido() { cerrar('error'); }
  function suspender() {
    if (conectado && contexto.state !== 'running') cerrar('error');
  }

  function cerrar(estado) {
    if (cerrado) return;
    cerrado = true;
    clearTimeout(espera);
    signal.removeEventListener('abort', cancelar);
    window.removeEventListener('pagehide', cancelar);
    contexto.onstatechange = null;
    if (socket) {
      socket.onopen = socket.onmessage = socket.onerror = socket.onclose = null;
      socket.close();
    }
    cortarAudio();
    if (procesador) {
      procesador.onaudioprocess = null;
      procesador.disconnect();
    }
    entrada?.disconnect();
    micro?.getTracks().forEach(pista => {
      pista.removeEventListener('ended', microPerdido);
      pista.stop();
    });
    contexto.close().catch(() => {});
    onFin(estado);
  }

  function reproducir(base64) {
    if (!conectado || !base64) return;
    if (base64.length > 2 * 1024 * 1024 || proximoAudio - contexto.currentTime > 30) {
      throw new Error('Audio fuera de rango');
    }
    const bytes = atob(base64);
    if (bytes.length % 2) throw new Error('PCM incompleto');
    const audio = contexto.createBuffer(1, bytes.length / 2, frecuenciaSalida);
    const muestras = audio.getChannelData(0);
    for (let i = 0; i < muestras.length; i++) {
      const pcm = bytes.charCodeAt(2*i) | (bytes.charCodeAt(2*i+1) << 8);
      muestras[i] = (pcm >= 32768 ? pcm - 65536 : pcm) / 32768;
    }
    const fuente = contexto.createBufferSource();
    fuente.buffer = audio;
    fuente.connect(contexto.destination);
    fuente.onended = () => {
      fuentes.delete(fuente);
      fuente.disconnect();
      if (!fuentes.size) onEstado('escuchando');
    };
    fuentes.add(fuente);
    const inicio = Math.max(proximoAudio, contexto.currentTime);
    fuente.start(inicio);
    proximoAudio = inicio + audio.duration;
    margenEco = proximoAudio + 0.12;
    onEstado('hablando');
  }

  function prepararAudio(metadata) {
    if (conectado) return;
    frecuenciaSalida = frecuencia(metadata.agent_output_audio_format);
    const codificar = codificador(contexto.sampleRate, frecuencia(metadata.user_input_audio_format));
    entrada = contexto.createMediaStreamSource(micro);
    procesador = contexto.createScriptProcessor(2048, 1, 1);
    procesador.onaudioprocess = evento => {
      evento.outputBuffer.getChannelData(0).fill(0);
      if (socket.readyState !== 1 || socket.bufferedAmount > 262144) return;
      try {
        const bloque = codificar(evento.inputBuffer.getChannelData(0),
          silenciado || fuentes.size > 0 || contexto.currentTime < margenEco);
        if (bloque) socket.send(JSON.stringify({ user_audio_chunk: bloque }));
      } catch { cerrar('error'); }
    };
    entrada.connect(procesador);
    procesador.connect(contexto.destination);
    conectado = true;
    clearTimeout(espera);
    onEstado('escuchando');
  }

  function recibir(evento) {
    if (cerrado) return;
    try {
      const mensaje = JSON.parse(evento.data);
      switch (mensaje.type) {
        case 'conversation_initiation_metadata':
          prepararAudio(mensaje.conversation_initiation_metadata_event);
          break;
        case 'user_transcript': {
          const texto = mensaje.user_transcription_event?.user_transcript?.trim();
          if (texto) { onFrase(texto); onEstado('pensando'); }
          break;
        }
        case 'agent_response': {
          const texto = mensaje.agent_response_event?.agent_response?.trim();
          if (texto) onRespuesta(texto);
          break;
        }
        case 'audio': reproducir(mensaje.audio_event?.audio_base_64); break;
        case 'interruption':
          cortarAudio();
          margenEco = contexto.currentTime + 0.12;
          onEstado('escuchando');
          break;
        case 'ping':
          socket.send(JSON.stringify({ type: 'pong', event_id: mensaje.ping_event.event_id }));
          break;
        case 'error': case 'client_error': cerrar('error'); break;
      }
    } catch { cerrar('error'); }
  }

  async function conectar() {
    try {
      // resume() se inicia en el gesto del visitante, también en iOS.
      await contexto.resume();
      if (cerrado) return;
      const flujo = await navigator.mediaDevices.getUserMedia({ audio: {
        channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true,
      } });
      if (cerrado) {
        flujo.getTracks().forEach(pista => pista.stop());
        return;
      }
      micro = flujo;
      const pistas = micro.getAudioTracks();
      if (!pistas.some(pista => pista.readyState === 'live')) throw new Error('Micrófono desconectado');
      pistas.forEach(pista => pista.addEventListener('ended', microPerdido));
      socket = new WebSocket(URL_AGENTE);
      socket.onopen = () => {
        try { socket.send(JSON.stringify({ type: 'conversation_initiation_client_data' })); }
        catch { cerrar('error'); }
      };
      socket.onmessage = recibir;
      socket.onerror = () => cerrar('error');
      socket.onclose = evento => cerrar(conectado && evento.code === 1000 ? 'inactivo' : 'error');
    } catch (error) {
      cerrar(error?.name === 'NotAllowedError' ? 'denegado' : 'error');
    }
  }

  signal.addEventListener('abort', cancelar, { once: true });
  window.addEventListener('pagehide', cancelar);
  contexto.onstatechange = suspender;
  conectar();
  return { silenciar(valor) {
    silenciado = valor;
    micro?.getAudioTracks().forEach(pista => { pista.enabled = !valor; });
  } };
}
