import origen from './assets/narracion-origen.mp3';
import nombre from './assets/narracion-nombre.mp3';
import amistad from './assets/narracion-amistad.mp3';
import cdm from './assets/narracion-cdm.mp3';

export const NARRACIONES = {
  origen: {
    id: 'origen',
    titulo: 'De la radio a la fundación',
    src: origen,
    transcripcion: 'En Ciudadanos del Mundo, la radio nos permitió acercarnos a otros países a través de su historia, su música y su gente. Con el tiempo, nuestros oyentes empezaron a decirnos: queremos viajar con ustedes. Aquella invitación nos dio un nuevo propósito. En dos mil tres creamos la Fundación Ciudadanos del Mundo para organizar viajes y eventos entre culturas. Así, las conversaciones que comenzaban frente a un micrófono encontraron también un lugar en la vida compartida.',
    duracion: 31.44,
  },
  nombre: {
    id: 'nombre',
    titulo: 'El nombre que nos encontró',
    src: nombre,
    transcripcion: 'Cuando preparaba el programa, todavía no encontraba el nombre. Un día, Tulio me contó su experiencia en la Gran Muralla China. Me dijo que allí se había sentido un verdadero ciudadano del mundo. Al escucharlo, supe que ese era el nombre que estaba buscando. Expresaba lo que yo quería compartir: la curiosidad por otras culturas y la posibilidad de encontrarnos a través del arte, la música y el turismo. Así nació el nombre Ciudadanos del Mundo.',
    duracion: 30.64,
  },
  amistad: {
    id: 'amistad',
    titulo: 'La verdadera ganancia',
    src: amistad,
    transcripcion: 'Tulio y yo acompañábamos a los grupos durante los viajes y estábamos pendientes de los detalles. Conocimos lugares muy distintos, pero el recuerdo más valioso fue la amistad que nació entre quienes viajaban con nosotros. Lo he dicho muchas veces: la verdadera ganancia de esos viajes fue la amistad. Todavía hay amigos que nos llaman y nos dicen que quieren volver a viajar juntos. Eso es lo que queremos cuidar: una comunidad que se encuentra, comparte y sigue unida.',
    duracion: 31.44,
  },
  cdm: {
    id: 'cdm',
    titulo: 'La conversación continúa en CDM',
    src: cdm,
    transcripcion: 'Ciudadanos del Mundo nació para escuchar y compartir otras culturas. Ahora queremos abrir una nueva ventana con CDM: un espacio de streaming donde esas voces, historias y experiencias puedan encontrarse otra vez. La tecnología cambia y nos ofrece nuevas posibilidades. El propósito que queremos llevar a esta etapa sigue siendo el encuentro: conversar, aprender unos de otros y compartir nuestra curiosidad por el mundo.',
    duracion: 29.68,
  },
};
