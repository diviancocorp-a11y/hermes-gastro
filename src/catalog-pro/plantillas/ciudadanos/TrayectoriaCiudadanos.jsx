import { useEffect, useRef, useState } from 'react';
import china from './assets/viaje-china-2007.jpg';
import tailandia from './assets/viaje-tailandia-2009.jpg';
import estambul from './assets/viaje-estambul-2010.jpg';
import singapur from './assets/viaje-singapur-2009.jpg';
import indonesia from './assets/viaje-indonesia-2009.jpg';
import malasia from './assets/viaje-malasia-2009.jpg';
import israel from './assets/viaje-israel-2010.jpg';
import paris from './assets/viaje-paris-2010.jpg';
import egipto from './assets/viaje-egipto-2010.jpg';
import NarracionCiudadanos from './NarracionCiudadanos';
import { NARRACIONES } from './narracionesCiudadanos';
import { NARRACIONES_VIAJES } from './narracionesViajesCiudadanos';
import archivo from './assets/archivo-encuentro-rumania.png';

const FACEBOOK = 'https://www.facebook.com/profile.php?id=100063579787226';
const CHINA = 'https://www.facebook.com/permalink.php?story_fbid=pfbid0YagW8sizseAAmw1Gq9L5LedxxtjNUy917HnHGQ5KtetTpcrJqyrYSwPjZYdpvyQAl&id=100063579787226';
const ENCUENTROS = [
  { id: 'china', lugar: 'China, un viaje compartido', tipo: 'Fecha del viaje', fecha: '2007', datetime: '2007', publicacion: 'Fotografía publicada el 28 de mayo de 2011', texto: 'Una mesa compartida en el álbum del viaje a China de 2007. La carta reúne este archivo y, por separado, el relato de Rosa fechado en 2008.', fuente: 'https://www.facebook.com/media/set/?set=a.106471659443622&type=3', foto: 'https://www.facebook.com/photo/?fbid=106472856110169&set=a.106471659443622', imagen: china, width: 1152, height: 864, alt: 'Viajeros compartiendo una comida en el archivo del viaje a China de 2007.', pie: 'Álbum del viaje a China, 2007. Fotografía publicada el 28 de mayo de 2011.', tono: 'teal', nota: 'Archivo fotográfico de China · 2007', carta: [
    'La fotografía pertenece al álbum del viaje a China de 2007 y muestra a varios viajeros compartiendo una comida. Fue publicada el 28 de mayo de 2011. Es una imagen del archivo de la comunidad que permite volver a un momento compartido.',
    'El álbum de 2007 y el relato de Rosa fechado en 2008 son registros distintos. No se atribuye esta fotografía al grupo descrito en aquel relato.',
  ], otroRelato: { titulo: 'Otro relato de China: Rosa, 2008', nota: 'Adaptación editorial del relato de Rosa', fecha: 'Fecha del relato: 17 de mayo de 2008 · Publicado el 21 de octubre de 2019', fuente: CHINA, parrafos: [
    'Un propósito común reúne a los 38 compañeros que aparecen en el relato de Rosa: conocer China. Hong Kong, Shenzhen, Shanghai, Xi’an y Beijing componen el recorrido que su memoria conserva. Esta adaptación recoge los hechos de aquella crónica sin presentarlos como una nueva narración de su autora.',
    'Templos y mercados de seda, los guerreros de terracota en Xi’an y la Gran Muralla forman parte de los recuerdos descritos. El valor del recorrido aparece también en la experiencia de compartirlo con otras personas.',
    'En la Ciudad Prohibida, la lluvia da paso a un momento de canto y compañía. Ese episodio cierra una memoria de viaje en la que conocer otros lugares también significa encontrarse. El relato está fechado el 17 de mayo de 2008 y fue publicado en Facebook el 21 de octubre de 2019.',
  ] } },
  { id: 'tailandia', lugar: 'Tailandia', tipo: 'Fecha del viaje', fecha: 'Agosto de 2009', datetime: '2009-08', publicacion: 'Fotografía publicada el 16 de junio de 2011', texto: 'Dos viajeras junto al Buda reclinado, en el archivo del viaje de agosto de 2009.', fuente: 'https://www.facebook.com/media/set/?set=a.112328438857944&type=3', foto: 'https://www.facebook.com/photo/?fbid=112329152191206&set=a.112328438857944', imagen: tailandia, width: 480, height: 640, alt: 'Dos viajeras junto al Buda reclinado, en el archivo del viaje a Tailandia.', pie: 'Álbum del viaje a Tailandia, agosto de 2009. Fotografía publicada el 16 de junio de 2011.', tono: 'coral', nota: 'Borrador editorial · pendiente de revisión', carta: [
    'Las fotografías permiten regresar a un encuentro sin confundir el momento vivido con la fecha en que se comparte su recuerdo. El archivo conserva el álbum «Viaje a Tahilandia Agosto 2009». La fotografía seleccionada fue publicada el 16 de junio de 2011.',
    'Este borrador acompaña esos datos y reserva un espacio para la memoria de sus protagonistas. El viaje está documentado; sus anécdotas, voces y detalles esperan una revisión de la fundación antes de formar parte de esta carta.',
  ] },
  { id: "singapur", lugar: "Singapur", tipo: "Fecha del viaje", fecha: "Septiembre de 2009", datetime: "2009-09", publicacion: "Fotografía publicada el 17 de junio de 2011", texto: "Dos figuras con vestuario teatral tradicional: una imagen para detenerse en los detalles del encuentro.", fuente: "https://www.facebook.com/media/set/?set=a.112617685495686&type=3", foto: "https://www.facebook.com/photo/?fbid=112617805495674&set=a.112617685495686", imagen: singapur, width: 640, height: 480, alt: "Dos figuras con vestuario teatral tradicional en el archivo del viaje a Singapur.", pie: "Archivo del viaje a Singapur, septiembre de 2009.", tono: "blue", nota: "Descripción editorial del archivo fotográfico", carta: [
    "En esta fotografía del viaje a Singapur, dos figuras con vestuario teatral tradicional invitan a mirar con atención. La ropa, sus formas y sus detalles ocupan el centro de una imagen que el archivo conserva del recorrido de septiembre de 2009.",
    "La fotografía fue publicada el 17 de junio de 2011. El álbum conserva la fotografía; las anécdotas podrán sumarse desde la memoria de sus protagonistas.",
  ] },
  { id: "indonesia", lugar: "Indonesia", tipo: "Fecha del viaje", fecha: "Septiembre de 2009", datetime: "2009-09", publicacion: "Fotografía publicada el 17 de junio de 2011", texto: "Milagro y Tulio en Yogyakarta: la leyenda del archivo celebra el encuentro con el templo de Borobudur.", fuente: "https://www.facebook.com/media/set/?set=a.112539318836856&type=3", foto: "https://www.facebook.com/photo/?fbid=112539382170183&set=a.112539318836856", imagen: indonesia, width: 640, height: 480, alt: "Milagro y Tulio en una fotografía del archivo del viaje a Indonesia.", pie: "Archivo del viaje a Indonesia, septiembre de 2009.", tono: "ochre", nota: "Adaptación editorial de la leyenda del archivo", carta: [
    "La leyenda de Milagro sitúa a Tulio y a ella en Yogyakarta, junto al templo de Borobudur. Sus palabras transmiten admiración por el lugar y el deseo de recomendarlo: un recuerdo concreto dentro del álbum del viaje a Indonesia de septiembre de 2009.",
    "La fotografía fue publicada el 17 de junio de 2011. Esta adaptación conserva el entusiasmo de esa breve nota. El encuentro queda contado desde la mirada que la propia Milagro dejó en el archivo.",
  ] },
  { id: "malasia", lugar: "Malasia", tipo: "Fecha del viaje", fecha: "Septiembre de 2009", datetime: "2009-09", publicacion: "Fotografía publicada el 17 de junio de 2011", texto: "Una bienvenida que también nombra a la comunidad: «Welcome to Malaysia» y «Ciudadanos del Mundo».", fuente: "https://www.facebook.com/media/set/?set=a.112525858838202&type=3", foto: "https://www.facebook.com/photo/?fbid=112526258838162&set=a.112525858838202", imagen: malasia, width: 640, height: 480, alt: "Una viajera junto a un cartel de bienvenida a Malasia que nombra a Ciudadanos del Mundo.", pie: "Archivo del viaje a Malasia, septiembre de 2009.", tono: "teal", nota: "Descripción editorial del archivo fotográfico", carta: [
    "Un cartel reúne dos nombres en la misma bienvenida: Malasia y Ciudadanos del Mundo. Junto a él aparece una viajera. La fotografía pertenece al archivo del recorrido de septiembre de 2009 y conserva ese gesto visible de recibimiento, con la comunidad nombrada en el propio letrero.",
    "La imagen fue publicada el 17 de junio de 2011. El álbum conserva la fotografía; las anécdotas podrán sumarse desde sus protagonistas. Aquí permanece ese detalle sencillo: llegar a otro lugar y encontrar una bienvenida.",
  ] },
  { id: "paris", lugar: "París", tipo: "Fecha del viaje", fecha: "Primavera de 2010", datetime: "2010", publicacion: "Fotografía publicada el 29 de mayo de 2011", texto: "La Torre Eiffel acompaña una fotografía del álbum de primavera: una pausa en el archivo viajero.", fuente: "https://www.facebook.com/media/set/?set=a.107002126057242&type=3", foto: "https://www.facebook.com/photo/?fbid=107002316057223&set=a.107002126057242", imagen: paris, width: 480, height: 640, alt: "Una viajera junto a la Torre Eiffel en el archivo del viaje a París.", pie: "Archivo del viaje a París, primavera de 2010.", tono: "coral", nota: "Descripción editorial del archivo fotográfico", carta: [
    "La Torre Eiffel aparece junto a una viajera en esta imagen del álbum de París, identificado como primavera de 2010. La estructura de la torre y la presencia de la viajera comparten el encuadre: un lugar reconocible y una pausa personal dentro del archivo de la comunidad.",
    "Publicada el 29 de mayo de 2011, la imagen conserva ese momento del recorrido. El álbum guarda la fotografía; las anécdotas podrán sumarse desde las voces de quienes estuvieron allí.",
  ] },
  { id: 'estambul', lugar: 'Estambul', tipo: 'Fecha del viaje', fecha: 'Septiembre de 2010', datetime: '2010-09', publicacion: 'Fotografía publicada el 29 de mayo de 2011', texto: 'Una viajera frente a Santa Sofía, en el archivo del viaje a Estambul de septiembre de 2010.', fuente: 'https://www.facebook.com/media/set/?set=a.107023026055152&type=3', foto: 'https://www.facebook.com/photo/?fbid=107023779388410&set=a.107023026055152', imagen: estambul, width: 640, height: 480, alt: 'Una viajera frente a Santa Sofía en el archivo del viaje a Estambul.', pie: 'Álbum del viaje a Estambul, septiembre de 2010. Fotografía publicada el 29 de mayo de 2011.', tono: 'blue', nota: 'Borrador editorial · pendiente de revisión', carta: [
    'La memoria de una comunidad también vive en sus álbumes. La fotografía seleccionada del archivo de Estambul sitúa el viaje en septiembre de 2010. Su publicación, el 29 de mayo de 2011, llegó después del encuentro.',
    'Aquí queda un espacio abierto para sumar el relato de quienes participaron. Este borrador se limita a la documentación disponible: no reconstruye conversaciones, recorridos ni experiencias que todavía no hayan sido confirmados.',
  ] },
  { id: 'egipto', lugar: 'Egipto', tipo: 'Fecha del viaje', fecha: 'Septiembre de 2010', datetime: '2010-09', publicacion: 'Fotografía publicada el 29 de mayo de 2011', texto: 'Dos viajeros junto a las pirámides, en el archivo del viaje a Egipto de septiembre de 2010.', fuente: 'https://www.facebook.com/media/set/?set=a.107005606056894&type=3', foto: 'https://www.facebook.com/photo/?fbid=107005862723535&set=a.107005606056894', imagen: egipto, width: 640, height: 480, alt: 'Dos viajeros junto a las pirámides, en el archivo del viaje a Egipto.', pie: 'Álbum del viaje a Egipto, septiembre de 2010. Fotografía publicada el 29 de mayo de 2011.', tono: 'ochre', nota: 'Borrador editorial · pendiente de revisión', carta: [
    'Las pirámides aparecen como fondo de una fotografía del álbum del viaje a Egipto de septiembre de 2010. La imagen fue publicada el 29 de mayo de 2011: la fecha de publicación es posterior al viaje.',
    'Este borrador acompaña una fotografía real del archivo y espera las palabras de sus protagonistas para ampliar la historia, sin atribuirle escenas o experiencias que la documentación disponible no permite afirmar.',
  ] },
  { id: "israel", lugar: "Israel · Tierra Santa", tipo: "Fecha del viaje", fecha: "Septiembre de 2010", datetime: "2010-09", publicacion: "Fotografía publicada el 30 de junio de 2011", texto: "Una parada del itinerario del álbum de Tierra Santa abre una reflexión sobre convivencia y libertad religiosa.", fuente: "https://www.facebook.com/media/set/?set=a.116258138464974&type=3", foto: "https://www.facebook.com/photo/?fbid=116258445131610&set=a.116258138464974", imagen: israel, width: 640, height: 480, alt: "Una viajera en una parada del itinerario del álbum de Tierra Santa.", pie: "Parada del itinerario documentado en el álbum de Tierra Santa, septiembre de 2010.", tono: "teal", nota: "Adaptación editorial de la leyenda del archivo", carta: [
    "La fotografía muestra una parada en Sinai Rest House. La leyenda recuerda un momento en el desierto del Sinaí durante el itinerario del álbum de Tierra Santa, fechado en septiembre de 2010. La pausa queda guardada junto a los demás recuerdos de aquel recorrido.",
    "Publicada el 30 de junio de 2011, la nota acompaña el recuerdo con una reflexión sobre judaísmo, cristianismo e islam, las minorías y la libertad religiosa. El recuerdo de viaje se abre así a una invitación a la convivencia y al respeto por distintas maneras de creer.",
  ] },
];
const RUMANIA = { id: 'rumania', lugar: 'Un encuentro con Rumania', tipo: 'Archivo sin datar', fecha: 'Fecha no confirmada', texto: 'Un recorte sobre la entrega de un traje típico rumano y un encuentro entre culturas.', imagen: archivo, tono: 'teal', nota: 'Lectura del archivo proporcionado por la fundación', carta: [
  'El recorte recoge la entrega de un traje típico rumano. Su pie de fotografía menciona a Milagro Camacho en compañía del embajador rumano.',
  'La fecha, el medio y el nombre del diplomático no quedan confirmados en el documento disponible. Este encuentro se presenta como un archivo sin datar, separado del orden cronológico de los viajes y relatos.',
] };

export default function TrayectoriaCiudadanos() {
  const [relato, setRelato] = useState(null);
  const recorrido = useRef(null);
  const burbuja = useRef(null);
  const modal = useRef(null);
  const origen = useRef(null);
  useEffect(() => {
    const linea = recorrido.current;
    const cursor = burbuja.current;
    const nodos = [...linea.querySelectorAll('[data-cdm-evento]')];
    const movimiento = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let recalcular = true;
    let puntos = [];
    let inicio = 0;
    let altoVentana = 0;
    let altoRecorrido = 0;
    let ultimo = -2;
    const sinMovimiento = () => {
      linea.removeAttribute('data-scroll-ready');
      linea.removeAttribute('data-tone');
      nodos.forEach((nodo) => nodo.removeAttribute('data-recorrido'));
      ultimo = -2;
    };
    const medir = () => {
      frame = 0;
      if (movimiento?.matches) { sinMovimiento(); return; }
      if (recalcular) {
        const scroll = window.scrollY;
        const caja = linea.getBoundingClientRect();
        inicio = caja.top + scroll;
        altoRecorrido = caja.height;
        altoVentana = window.innerHeight;
        puntos = nodos.map((nodo) => {
          const marca = nodo.querySelector('.cdm-trayectoria__marca').getBoundingClientRect();
          return marca.top + marca.height / 2 + scroll;
        });
        recalcular = false;
      }
      if (!puntos.length) return;
      const posicion = Math.min(altoRecorrido, Math.max(0, window.scrollY + altoVentana / 2 - inicio));
      cursor.style.transform = `translate3d(-50%, ${posicion.toFixed(2)}px, 0)`;
      let paso = -1;
      while (paso + 1 < puntos.length && puntos[paso + 1] <= inicio + posicion + .5) paso += 1;
      if (paso !== ultimo) {
        nodos.forEach((nodo, indice) => { nodo.dataset.recorrido = String(indice <= paso); });
        linea.dataset.tone = paso >= 0 ? nodos[paso].dataset.tone : 'teal';
        ultimo = paso;
      }
      linea.dataset.scrollReady = 'true';
    };
    const programar = () => { if (!frame) frame = window.requestAnimationFrame(medir); };
    const actualizarGeometria = () => { recalcular = true; programar(); };
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(actualizarGeometria);
    observer?.observe(linea);
    observer?.observe(document.documentElement);
    nodos.forEach((nodo) => observer?.observe(nodo));
    window.addEventListener('scroll', programar, { passive: true });
    window.addEventListener('resize', actualizarGeometria);
    linea.addEventListener('load', actualizarGeometria, true);
    movimiento?.addEventListener?.('change', actualizarGeometria);
    programar();
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('scroll', programar);
      window.removeEventListener('resize', actualizarGeometria);
      linea.removeEventListener('load', actualizarGeometria, true);
      movimiento?.removeEventListener?.('change', actualizarGeometria);
      sinMovimiento();
      cursor.style.removeProperty('transform');
    };
  }, []);
  useEffect(() => {
    if (!relato) return;
    if (!modal.current.open) modal.current.showModal();
    modal.current.querySelector('.cdm-carta__cuerpo').scrollTop = 0;
  }, [relato]);
  const abrir = (encuentro, event) => { origen.current = event.currentTarget; setRelato(encuentro); };
  const cerrar = () => modal.current.close();
  const evento = (encuentro, indice) => <article data-cdm-evento={encuentro.id} data-tone={encuentro.tono} className={`cdm-trayectoria__evento${indice % 2 ? ' cdm-trayectoria__evento--inverso' : ''}`}>
    <span className="cdm-trayectoria__marca" aria-hidden="true" />
    <figure><button className="cdm-trayectoria__imagen" type="button" aria-label={`Abrir la historia de ${encuentro.lugar} desde la imagen`} onClick={(event) => abrir(encuentro, event)}><img src={encuentro.imagen} width={encuentro.width || 720} height={encuentro.height || 1280} loading="lazy" alt={encuentro.id === 'rumania' ? 'Recorte del archivo: traje típico rumano y encuentro cultural.' : encuentro.alt} /></button><figcaption>{encuentro.id === 'rumania' ? 'Archivo proporcionado por la fundación.' : <>{encuentro.pie}<a href={encuentro.foto} target="_blank" rel="noopener noreferrer">Ver fotografía original</a></>}</figcaption></figure>
    <div className="cdm-trayectoria__informacion"><div className="cdm-trayectoria__fecha"><span>{encuentro.tipo}</span>{encuentro.datetime ? <time dateTime={encuentro.datetime}>{encuentro.fecha}</time> : <p>{encuentro.fecha}</p>}{encuentro.publicacion && <small>{encuentro.publicacion}</small>}</div><h3>{encuentro.lugar}</h3><p>{encuentro.texto}</p><button className="cdm-carta-link cdm-trayectoria__abrir" type="button" aria-label={`Leer la historia de ${encuentro.lugar}`} onClick={(event) => abrir(encuentro, event)}>Leer esta historia <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M5 19 19 5M5 5h14v14" /></svg></button></div>
  </article>;
  return <section className="cdm-trayectoria cdm-section" aria-labelledby="cdm-trayectoria-titulo">
    <div className="cdm-wrap">
      <div className="cdm-editorial"><h2 id="cdm-trayectoria-titulo">Una historia de <em>encuentros</em></h2><div><p>Viajes, relatos y archivos de una comunidad que se encuentra. Cada hito distingue su fecha de viaje, la fecha del relato o la de publicación. Una publicación no confirma por sí sola cuándo ocurrió un viaje. Los viajes que comparten mes se agrupan sin afirmar cuál ocurrió primero.</p><NarracionCiudadanos narracion={NARRACIONES.amistad} /></div></div>
      <div className="cdm-trayectoria__recorrido" ref={recorrido}><span className="cdm-trayectoria__burbuja" data-cdm-burbuja aria-hidden="true" ref={burbuja} /><ol className="cdm-trayectoria__lista">{ENCUENTROS.map((encuentro, indice) => <li key={encuentro.id}>{evento(encuentro, indice)}</li>)}</ol><div className="cdm-trayectoria__sin-fecha">{evento(RUMANIA, ENCUENTROS.length)}</div></div>
      <p className="cdm-trayectoria__memoria">Una <a href={FACEBOOK} target="_blank" rel="noopener noreferrer">publicación del 26 de agosto de 2020</a> describía una comunidad viajera unida por la gastronomía y la convivencia, y mencionaba más de 400 miembros en aquel momento. Es un dato histórico, no una cifra actual de la fundación.</p>
    </div>
    <dialog className="cdm-carta cdm-trayectoria__carta" ref={modal} aria-labelledby="cdm-relato-titulo" onCancel={(event) => { event.preventDefault(); cerrar(); }} onClose={() => { setRelato(null); origen.current?.focus({ preventScroll: true }); }}>
      <div className="cdm-carta__barra"><button className="cdm-carta__cerrar" type="button" onClick={cerrar} aria-label="Cerrar historia"><svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="m6 6 12 12M18 6 6 18" /></svg></button></div>
      <div className="cdm-carta__cuerpo"><h2 id="cdm-relato-titulo">{relato?.lugar}</h2>{relato && <><p className="cdm-trayectoria__nota-carta">{relato.nota}</p><p className="cdm-nota">{relato.tipo}: {relato.fecha}{relato.publicacion && ` · ${relato.publicacion}`}</p>{NARRACIONES_VIAJES[relato.id] && <NarracionCiudadanos key={relato.id} narracion={NARRACIONES_VIAJES[relato.id]} />}<div className="cdm-trayectoria__texto-carta">{relato.carta.map((parrafo) => <p key={parrafo}>{parrafo}</p>)}</div>{relato.otroRelato && <section className="cdm-trayectoria__otro-relato" aria-label="Relato independiente del álbum de 2007"><h3>{relato.otroRelato.titulo}</h3><p className="cdm-trayectoria__nota-carta">{relato.otroRelato.nota}</p><p className="cdm-nota">{relato.otroRelato.fecha}</p>{relato.otroRelato.parrafos.map((parrafo) => <p key={parrafo}>{parrafo}</p>)}<a className="cdm-carta-link" href={relato.otroRelato.fuente} target="_blank" rel="noopener noreferrer">Consultar el relato de Rosa en Facebook <span aria-hidden="true">↗</span></a></section>}{relato.id === 'rumania' ? <><img className="cdm-trayectoria__recorte" src={archivo} width="720" height="1280" alt="Recorte completo del archivo sobre el encuentro con Rumania." /><a className="cdm-carta-link" href={archivo} target="_blank" rel="noopener noreferrer">Abrir el recorte completo</a></> : <a className="cdm-carta-link" href={relato.fuente} target="_blank" rel="noopener noreferrer">Consultar la fuente en Facebook <span aria-hidden="true">↗</span></a>}</>}</div>
    </dialog>
  </section>;
}
