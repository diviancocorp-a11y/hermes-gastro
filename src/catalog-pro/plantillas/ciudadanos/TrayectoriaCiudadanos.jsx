import { useEffect, useRef, useState } from 'react';
import caracas from './assets/caracas-avila.jpg';
import margarita from './assets/margarita-playa.jpg';
import archivo from './assets/archivo-encuentro-rumania.png';

const FACEBOOK = 'https://www.facebook.com/profile.php?id=100063579787226';
const CHINA = 'https://www.facebook.com/permalink.php?story_fbid=pfbid0YagW8sizseAAmw1Gq9L5LedxxtjNUy917HnHGQ5KtetTpcrJqyrYSwPjZYdpvyQAl&id=100063579787226';
const ENCUENTROS = [
  { id: 'china', lugar: 'China, cinco ciudades compartidas', tipo: 'Fecha del relato', fecha: '17 de mayo de 2008', datetime: '2008-05-17', publicacion: 'Publicado el 21 de octubre de 2019', texto: 'Hong Kong, Shenzhen, Shanghai, Xi’an y Beijing: cinco ciudades en una memoria compartida por 38 compañeros.', fuente: CHINA, imagen: caracas, contexto: 'Caracas y el Ávila. Paisaje de contexto.', tono: 'teal', nota: 'Adaptación editorial del relato de Rosa', carta: [
    'Un propósito común reúne a los 38 compañeros que aparecen en el relato de Rosa: conocer China. Hong Kong, Shenzhen, Shanghai, Xi’an y Beijing componen el recorrido que su memoria conserva. Esta adaptación recoge los hechos de aquella crónica sin presentarlos como una nueva narración de su autora.',
    'Templos y mercados de seda, los guerreros de terracota en Xi’an y la Gran Muralla forman parte de los recuerdos descritos. El valor del recorrido aparece también en la experiencia de compartirlo con otras personas.',
    'En la Ciudad Prohibida, la lluvia da paso a un momento de canto y compañía. Ese episodio cierra una memoria de viaje en la que conocer otros lugares también significa encontrarse. El relato está fechado el 17 de mayo de 2008 y fue publicado en Facebook el 21 de octubre de 2019.',
  ] },
  { id: 'tailandia', lugar: 'Tailandia', tipo: 'Fecha del viaje', fecha: 'Agosto de 2009', datetime: '2009-08', publicacion: 'Álbum publicado el 16 de junio de 2011', texto: 'Un viaje conservado en un álbum de 143 fotografías del archivo de la comunidad.', fuente: FACEBOOK, imagen: margarita, contexto: 'Playa El Agua, Margarita. Paisaje de contexto.', tono: 'coral', nota: 'Borrador editorial · pendiente de revisión', carta: [
    'Las fotografías permiten regresar a un encuentro sin confundir el momento vivido con la fecha en que se comparte su recuerdo. El archivo conserva el álbum «Viaje a Tahilandia Agosto 2009», publicado el 16 de junio de 2011, con 143 fotografías.',
    'Este borrador acompaña esos datos y reserva un espacio para la memoria de sus protagonistas. El viaje está documentado; sus anécdotas, voces y detalles esperan una revisión de la fundación antes de formar parte de esta carta.',
  ] },
  { id: 'estambul', lugar: 'Estambul', tipo: 'Fecha del viaje', fecha: 'Septiembre de 2010', datetime: '2010-09', publicacion: 'Álbum publicado el 30 de mayo de 2011', texto: 'Treinta y siete fotografías conservan la referencia de este viaje compartido.', fuente: FACEBOOK, imagen: caracas, contexto: 'Caracas y el Ávila. Paisaje de contexto.', tono: 'blue', nota: 'Borrador editorial · pendiente de revisión', carta: [
    'La memoria de una comunidad también vive en sus álbumes. El de Estambul reúne 37 fotografías y sitúa el viaje en septiembre de 2010. Su publicación, el 30 de mayo de 2011, llegó después del encuentro.',
    'Aquí queda un espacio abierto para sumar el relato de quienes participaron. Este borrador se limita a la documentación disponible: no reconstruye conversaciones, recorridos ni experiencias que todavía no hayan sido confirmados.',
  ] },
  { id: 'egipto', lugar: 'Egipto', tipo: 'Fecha de publicación', fecha: '17 de octubre de 2019', datetime: '2019-10-17', texto: 'Una referencia del archivo que invita a recuperar la memoria del viaje, cuya fecha aún no está confirmada.', fuente: FACEBOOK, imagen: margarita, contexto: 'Playa El Agua, Margarita. Paisaje de contexto.', tono: 'ochre', nota: 'Borrador editorial · pendiente de revisión', carta: [
    'Hay recuerdos que llegan hasta nosotros a través de una publicación. Egipto aparece en el archivo de la comunidad el 17 de octubre de 2019. Esa fecha corresponde a la publicación y no confirma cuándo ocurrió el viaje.',
    'Este borrador reserva el lugar de una futura memoria compartida. Espera las imágenes y las palabras de sus protagonistas para ampliar la historia sin atribuirle escenas o experiencias que el archivo disponible no permite afirmar.',
  ] },
];
const RUMANIA = { id: 'rumania', lugar: 'Un encuentro con Rumania', tipo: 'Archivo sin datar', fecha: 'Fecha no confirmada', texto: 'Un recorte sobre la entrega de un traje típico rumano y un encuentro entre culturas.', imagen: archivo, tono: 'teal', nota: 'Lectura del archivo proporcionado por la fundación', carta: [
  'El recorte recoge la entrega de un traje típico rumano. Su pie de fotografía menciona a Milagro Camacho en compañía del embajador rumano.',
  'La fecha, el medio y el nombre del diplomático no quedan confirmados en el documento disponible. Este encuentro se presenta como un archivo sin datar, separado del orden cronológico de los viajes y relatos.',
] };

export default function TrayectoriaCiudadanos() {
  const [activo, setActivo] = useState('china');
  const [relato, setRelato] = useState(null);
  const recorrido = useRef(null);
  const modal = useRef(null);
  const origen = useRef(null);
  useEffect(() => {
    const nodos = [...recorrido.current.querySelectorAll('[data-cdm-evento]')];
    let frame = 0;
    let visible = true;
    let actual = 'china';
    const medir = () => {
      frame = 0;
      if (!visible) return;
      let elegido = null;
      let distancia = Infinity;
      for (const nodo of nodos) {
        const rect = nodo.getBoundingClientRect();
        const delta = Math.abs(rect.top + rect.height / 2 - window.innerHeight / 2);
        if (delta < distancia) { distancia = delta; elegido = nodo.dataset.cdmEvento; }
      }
      if (elegido && elegido !== actual) { actual = elegido; setActivo(elegido); }
    };
    const programar = () => { if (!frame) frame = window.requestAnimationFrame(medir); };
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) programar(); }, { rootMargin: '120px 0px' });
    observer?.observe(recorrido.current);
    window.addEventListener('scroll', programar, { passive: true });
    window.addEventListener('resize', programar);
    programar();
    return () => { if (frame) window.cancelAnimationFrame(frame); observer?.disconnect(); window.removeEventListener('scroll', programar); window.removeEventListener('resize', programar); };
  }, []);
  useEffect(() => {
    if (!relato) return;
    if (!modal.current.open) modal.current.showModal();
    modal.current.querySelector('.cdm-carta__cuerpo').scrollTop = 0;
  }, [relato]);
  const abrir = (encuentro, event) => { origen.current = event.currentTarget; setRelato(encuentro); };
  const cerrar = () => modal.current.close();
  const evento = (encuentro, indice) => <article data-cdm-evento={encuentro.id} data-tone={encuentro.tono} className={`cdm-trayectoria__evento${activo === encuentro.id ? ' cdm-trayectoria__evento--activo' : ''}${indice % 2 ? ' cdm-trayectoria__evento--inverso' : ''}`}>
    <span className="cdm-trayectoria__pulso" aria-hidden="true" />
    <figure><button className="cdm-trayectoria__imagen" type="button" aria-label={`Abrir la historia de ${encuentro.lugar} desde la imagen`} onClick={(event) => abrir(encuentro, event)}><img src={encuentro.imagen} width={encuentro.id === 'rumania' ? 720 : 1920} height={encuentro.id === 'rumania' ? 1280 : 1440} loading="lazy" alt={encuentro.id === 'rumania' ? 'Recorte del archivo: traje típico rumano y encuentro cultural.' : `Imagen provisional: ${encuentro.contexto}`} /></button><figcaption>{encuentro.id === 'rumania' ? 'Archivo proporcionado por la fundación.' : <>Imagen de ejemplo · pendiente del archivo de la fundación<span>{encuentro.contexto}</span></>}</figcaption></figure>
    <div className="cdm-trayectoria__informacion"><div className="cdm-trayectoria__fecha"><span>{encuentro.tipo}</span>{encuentro.datetime ? <time dateTime={encuentro.datetime}>{encuentro.fecha}</time> : <p>{encuentro.fecha}</p>}{encuentro.publicacion && <small>{encuentro.publicacion}</small>}</div><h3>{encuentro.lugar}</h3><p>{encuentro.texto}</p><button className="cdm-carta-link cdm-trayectoria__abrir" type="button" aria-label={`Leer la historia de ${encuentro.lugar}`} onClick={(event) => abrir(encuentro, event)}>Leer esta historia <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M5 19 19 5M5 5h14v14" /></svg></button></div>
  </article>;
  return <section className="cdm-trayectoria cdm-section" aria-labelledby="cdm-trayectoria-titulo">
    <div className="cdm-wrap">
      <div className="cdm-editorial"><h2 id="cdm-trayectoria-titulo">Una historia de <em>encuentros</em></h2><p>Viajes, relatos y archivos de una comunidad que se encuentra. Cada hito distingue su fecha de viaje, la fecha del relato o la de publicación. Una publicación no confirma por sí sola cuándo ocurrió un viaje.</p></div>
      <div className="cdm-trayectoria__recorrido" ref={recorrido}><ol className="cdm-trayectoria__lista">{ENCUENTROS.map((encuentro, indice) => <li key={encuentro.id}>{evento(encuentro, indice)}</li>)}</ol><div className="cdm-trayectoria__sin-fecha">{evento(RUMANIA, ENCUENTROS.length)}</div></div>
      <p className="cdm-trayectoria__memoria">Una <a href={FACEBOOK} target="_blank" rel="noopener noreferrer">publicación del 26 de agosto de 2020</a> describía una comunidad viajera unida por la gastronomía y la convivencia, y mencionaba más de 400 miembros en aquel momento. Es un dato histórico, no una cifra actual de la fundación.</p>
    </div>
    <dialog className="cdm-carta cdm-trayectoria__carta" ref={modal} aria-labelledby="cdm-relato-titulo" onCancel={(event) => { event.preventDefault(); cerrar(); }} onClose={() => { setRelato(null); origen.current?.focus({ preventScroll: true }); }}>
      <div className="cdm-carta__barra"><button className="cdm-carta__cerrar" type="button" onClick={cerrar} aria-label="Cerrar historia"><svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="m6 6 12 12M18 6 6 18" /></svg></button></div>
      <div className="cdm-carta__cuerpo"><h2 id="cdm-relato-titulo">{relato?.lugar}</h2>{relato && <><p className="cdm-trayectoria__nota-carta">{relato.nota}</p><p className="cdm-nota">{relato.tipo}: {relato.fecha}{relato.publicacion && ` · ${relato.publicacion}`}</p><div className="cdm-trayectoria__texto-carta">{relato.carta.map((parrafo) => <p key={parrafo}>{parrafo}</p>)}</div>{relato.id === 'rumania' ? <><img className="cdm-trayectoria__recorte" src={archivo} width="720" height="1280" alt="Recorte completo del archivo sobre el encuentro con Rumania." /><a className="cdm-carta-link" href={archivo} target="_blank" rel="noopener noreferrer">Abrir el recorte completo</a></> : <a className="cdm-carta-link" href={relato.fuente} target="_blank" rel="noopener noreferrer">Consultar la fuente en Facebook <span aria-hidden="true">↗</span></a>}</>}</div>
    </dialog>
  </section>;
}
