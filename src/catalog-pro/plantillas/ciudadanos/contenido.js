export const FUNDACION = {
  nombre: 'Fundación Ciudadanos del Mundo',
  email: 'f.ciudadmundo@gmail.com',
  telefono: '+58 212 574 3464',
  celular: '+58 414 300 1727',
  direccion: 'Edif. Centro Parque Carabobo, Torre A, Piso 7, Ofic. 712, Av. Universidad, Caracas, Venezuela.',
  rif: 'J-31038798-2',
};

export const VISION = [
  { nombre: 'CDM', propuesta: 'Un canal para conversar', texto: 'Un canal de streaming con base en Margarita: un espacio para que las voces, las ideas y las culturas se encuentren.' },
  { nombre: 'Museo Internacional', propuesta: 'Culturas en un mismo lugar', texto: 'Un espacio de muestras dedicado a las culturas del mundo, pensado desde la isla de Margarita.' },
  { nombre: 'Villa Consular', propuesta: 'Un lugar para el intercambio', texto: 'Un espacio de encuentro entre delegados de distintas naciones, con Margarita como punto de conexión.' },
];

export const INTERESES = [
  { id: 'artistas', nombre: 'Soy artista', asunto: 'Participación artística', texto: 'Me gustaría conversar sobre cómo participar como artista en los proyectos de la fundación.' },
  { id: 'alianzas', nombre: 'Quiero proponer una alianza', asunto: 'Propuesta de alianza', texto: 'Me gustaría proponer una alianza con la Fundación Ciudadanos del Mundo.' },
  { id: 'colaboracion', nombre: 'Quiero colaborar', asunto: 'Colaboración con la fundación', texto: 'Me gustaría conocer las formas de colaborar con los proyectos de la Fundación Ciudadanos del Mundo.' },
];

export function enlaceColaboracion(interes) {
  const elegido = INTERESES.find((item) => item.id === interes) || INTERESES[0];
  return `mailto:${FUNDACION.email}?subject=${encodeURIComponent(elegido.asunto)}&body=${encodeURIComponent(`Hola, Fundación Ciudadanos del Mundo.\n\n${elegido.texto}\n\nMi nombre es: \nMi contacto es: `)}`;
}

export const INTENCION = [
  'Hay momentos en la vida de una creadora —y en la historia de una sociedad— en los que las palabras dejan de ser suficientes para expresar lo que el alma anhela. De esa necesidad profunda de dejar un testimonio tangible, permanente y esperanzador para Caracas y para el mundo, nace «Libertad y Paz».',
  'A lo largo de mi trayectoria al frente de la Fundación Ciudadanos del Mundo, he tenido el privilegio de observar cómo el arte tiende puentes donde antes había distancias, y cómo los seres humanos, sin importar su origen, comparten un mismo latido universal. Ese latido tiene dos nombres esenciales: la libertad y la paz.',
  'Me inspiré en la Libertad porque estoy convencida de que no es un regalo dado de una vez y para siempre, sino una conquista interior y colectiva; es la fuerza que nos impulsa a romper las ataduras de la adversidad, del miedo y de cualquier limitación que nos impida desplegar nuestro verdadero potencial humano. Quise plasmarla en una silueta que se eleva con dignidad, abierta al cielo y al horizonte, porque ser libre es, ante todo, tener el espacio para ser y crecer.',
  'Me inspiré en la Paz porque la libertad sin armonía sería un vuelo sin destino. La paz es el equilibrio que sostiene la vida en comunidad, la serenidad que nos permite mirarnos como iguales y construir juntos el porvenir. Elegí el bronce para dar cuerpo a esta unión porque es un material noble que desafía los siglos: así como el bronce adquiere mayor carácter con el paso del tiempo, la verdadera paz se fortalece con la madurez y el compromiso de cada generación.',
  'Al concebir la base de la obra como un reloj —la memoria histórica del tiempo—, quise recordar que nada ocurre fuera de la historia. Cada hora vivida, cada esfuerzo de nuestros ciudadanos y cada sueño compartido quedan grabados en la memoria de la ciudad. La silueta posada sobre ese reloj es un mensaje silencioso pero firme para quienes transiten frente a ella: el tiempo nos observa, y lo que hagamos hoy por la libertad y la paz será nuestro mayor legado para el mañana.',
  'Con esta obra entrego mi corazón de artista y mi compromiso de ciudadana, con la ilusión de que «Libertad y Paz» se convierta en un punto de encuentro, reflexión y luz para todos los que habitamos y amamos esta tierra.',
];
