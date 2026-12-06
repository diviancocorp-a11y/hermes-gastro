import caracas from './assets/caracas-avila.jpg';
import margarita from './assets/margarita-playa.jpg';

const FACEBOOK = 'https://www.facebook.com/profile.php?id=100063579787226';
const CHINA = 'https://www.facebook.com/permalink.php?story_fbid=pfbid0YagW8sizseAAmw1Gq9L5LedxxtjNUy917HnHGQ5KtetTpcrJqyrYSwPjZYdpvyQAl&id=100063579787226';
const ENCUENTROS = [
  { lugar: 'China, cinco ciudades compartidas', tipo: 'Fecha del relato', fecha: '17 de mayo de 2008', datetime: '2008-05-17', publicacion: 'Publicado el 21 de octubre de 2019', texto: 'En su relato, Rosa recuerda a 38 compañeros con un propósito común: conocer China. El recorrido por Hong Kong, Shenzhen, Shanghai, Xi’an y Beijing enlaza templos, mercados de seda, los guerreros de terracota y la Gran Muralla. Una lluvia en la Ciudad Prohibida termina convertida en un momento de canto y compañía.', fuente: CHINA },
  { lugar: 'Tailandia', tipo: 'Fecha del viaje', fecha: 'Agosto de 2009', datetime: '2009-08', publicacion: 'Álbum publicado el 16 de junio de 2011', texto: 'El álbum «Viaje a Tahilandia Agosto 2009» conserva 143 fotografías en el archivo de la comunidad.', fuente: FACEBOOK },
  { lugar: 'Estambul', tipo: 'Fecha del viaje', fecha: 'Septiembre de 2010', datetime: '2010-09', publicacion: 'Álbum publicado el 30 de mayo de 2011', texto: 'Un álbum de 37 fotografías recoge este viaje compartido. La publicación del archivo es posterior al encuentro.', fuente: FACEBOOK },
  { lugar: 'Egipto', tipo: 'Fecha de publicación', fecha: '17 de octubre de 2019', datetime: '2019-10-17', texto: 'Una publicación del archivo recuerda Egipto. La fecha disponible corresponde a la publicación y no confirma cuándo se realizó el viaje.', fuente: FACEBOOK },
];

export default function TrayectoriaCiudadanos() {
  return <section className="cdm-trayectoria cdm-section" aria-labelledby="cdm-trayectoria-titulo">
    <div className="cdm-wrap">
      <div className="cdm-editorial"><h2 id="cdm-trayectoria-titulo">Una historia de <em>encuentros</em></h2><p>Viajar también es compartir una mesa, una conversación y una forma distinta de mirar el mundo. El archivo de la comunidad guarda algunas de esas experiencias. Distinguimos las fechas de los viajes, los relatos y sus publicaciones. La fecha de un relato o publicación no acredita por sí sola cuándo ocurrió el viaje.</p></div>
      <ol className="cdm-trayectoria__lista">{ENCUENTROS.map((encuentro) => <li key={encuentro.lugar}>
        <div className="cdm-trayectoria__fecha"><span>{encuentro.tipo}</span><time dateTime={encuentro.datetime}>{encuentro.fecha}</time>{encuentro.publicacion && <small>{encuentro.publicacion}</small>}</div>
        <div><h3>{encuentro.lugar}</h3><p>{encuentro.texto}</p><a href={encuentro.fuente} target="_blank" rel="noopener noreferrer">Consultar el archivo en Facebook <span aria-hidden="true">↗</span></a></div>
      </li>)}</ol>
      <div className="cdm-trayectoria__imagenes">
        <figure><img src={caracas} width="1920" height="1440" loading="lazy" alt="Imagen provisional de contexto: Caracas y el Ávila." /><figcaption>Imagen de ejemplo · pendiente del archivo de la fundación<span>Caracas y el Ávila. Paisaje de contexto.</span></figcaption></figure>
        <figure><img src={margarita} width="1200" height="900" loading="lazy" alt="Imagen provisional de contexto: Playa El Agua, Margarita." /><figcaption>Imagen de ejemplo · pendiente del archivo de la fundación<span>Playa El Agua, Margarita. Paisaje de contexto.</span></figcaption></figure>
      </div>
      <p className="cdm-trayectoria__memoria">Una <a href={FACEBOOK} target="_blank" rel="noopener noreferrer">publicación del 26 de agosto de 2020</a> describía una comunidad viajera unida por la gastronomía y la convivencia, y mencionaba más de 400 miembros en aquel momento. Es un dato histórico, no una cifra actual de la fundación.</p>
    </div>
  </section>;
}
