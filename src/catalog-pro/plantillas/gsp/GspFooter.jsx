import IconoMusica from "../../IconoMusica";
import useCatalogMusic from "../../useCatalogMusic";
import { CONTACTO, EMPRESA } from "./contenido";
import { Foto } from "./GspPartes";

function MusicaFooter() {
  const [on, alternar] = useCatalogMusic();

  return (
    <button type="button" className="gsp-btn gsp-btn--linea gsp-footer__musica" onClick={alternar} aria-pressed={on}>
      <IconoMusica on={on} />
      Música
    </button>
  );
}

export default function GspFooter({ enIntro, musica, numero, secciones, enlaceNav }) {
  return (
    <footer className="cp-root gsp-footer" inert={enIntro}>
      <div className="gsp-wrap">
        <div className="gsp-footer__principal">
          <div className="gsp-footer__marca">
            <Foto nombre="logo-gsp-blanco" alt={EMPRESA.nombre} />
            <p>{EMPRESA.rubro}</p>
          </div>
          <div className="gsp-footer__acciones">
            {musica && <MusicaFooter />}
            <a className="gsp-btn gsp-btn--blanco" {...enlaceNav("contacto")}>Contactar con GSP</a>
          </div>
        </div>

        <div className="gsp-footer__enlaces">
          <nav aria-label="Secciones al pie">
            <ul>
              {secciones.map(({ id, texto }) => <li key={id}><a {...enlaceNav(id)}>{texto}</a></li>)}
            </ul>
          </nav>
          <ul aria-label="Canales de contacto">
            <li><a href={`https://wa.me/${numero}`} target="_blank" rel="noopener noreferrer">WhatsApp</a></li>
            <li><a href={`mailto:${CONTACTO.email}`}>{CONTACTO.email}</a></li>
            <li><a href={`https://www.instagram.com/${EMPRESA.instagram}/`} target="_blank" rel="noopener noreferrer">Instagram</a></li>
          </ul>
        </div>

        <div className="gsp-footer__legal">
          <p><span translate="no">{EMPRESA.razonSocial}</span> · RIF {EMPRESA.rif}</p>
          <p translate="no">&copy; {new Date().getFullYear()} {EMPRESA.nombre}</p>
        </div>
      </div>
    </footer>
  );
}
