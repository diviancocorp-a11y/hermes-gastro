import "./gsp-footer.css";
import { CONTACTO, EMPRESA } from "./contenido";
import { Foto } from "./GspPartes";
import { soloDigitos, urlWhatsapp } from "./gspContactoUtil";

const DICO_URL = "https://divianco.app";
const EXTERNO = { target: "_blank", rel: "noopener noreferrer" };

export default function GspFooter({ enIntro, numero, secciones, enlaceNav, ficha }) {
  const whatsapp = `https://wa.me/${numero}`;
  const whatsappVisible = numero === CONTACTO.whatsapp ? CONTACTO.whatsappVisible : "+" + numero;
  const correo = `mailto:${CONTACTO.email}`;

  return (
    <footer className="cp-root gsp-footer" inert={enIntro}>
      <div className="gsp-footer__franja">
        <div className="gsp-wrap gsp-footer__cabecera">
          <div className="gsp-footer__marca">
            <Foto nombre="logo-gsp-blanco" alt={EMPRESA.nombre} />
            <p>{EMPRESA.rubro}</p>
          </div>

          <h2 className="gsp-footer__invitacion">Hablemos de su operación.</h2>

          <div className="gsp-footer__acciones">
            <a className="gsp-btn gsp-btn--blanco" {...enlaceNav("contacto")}>Contactar con GSP</a>
            <ul className="gsp-footer__redes" aria-label="Canales de GSP Tecnole">
              <li>
                <a className="gsp-footer__capsula" href={whatsapp} {...EXTERNO}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="currentColor" stroke="none" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.297-.497.1-.198.05-.371-.025-.52-.074-.149-.668-1.612-.916-2.207-.241-.579-.486-.5-.668-.51l-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.064 2.875 1.213 3.074.149.198 2.095 3.2 5.076 4.487.71.306 1.263.489 1.694.625.712.227 1.36.195 1.872.118.57-.085 1.758-.719 2.006-1.413.247-.694.247-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z" />
                  </svg>
                  <span>WhatsApp</span>
                </a>
              </li>
              <li>
                <a className="gsp-footer__capsula" href={`https://www.instagram.com/${EMPRESA.instagram}/`} {...EXTERNO}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="3" y="3" width="18" height="18" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                  </svg>
                  <span>Instagram</span>
                </a>
              </li>
              <li>
                <a className="gsp-footer__capsula" href={correo}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="m4 6 8 7 8-7" />
                  </svg>
                  <span>Correo</span>
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="gsp-wrap">
        <div className="gsp-footer__columnas">
          <div>
            <h2>Legales</h2>
            <ul>
              <li><a href={`${DICO_URL}/terminos`}>Términos de Dico</a></li>
              <li><a href={`${DICO_URL}/privacidad`}>Privacidad de Dico</a></li>
              <li><a href={`${DICO_URL}/privacidad#cookies`}>Cookies de Dico</a></li>
            </ul>
          </div>
          <div>
            <h2>Ayuda</h2>
            <ul>
              {ficha && <li><a {...ficha}>Ficha técnica de Fausto</a></li>}
              <li><a href={urlWhatsapp(numero, "Hola, quisiera hacer una consulta técnica sobre Fausto Valve.")} {...EXTERNO}>Consultar por Fausto</a></li>
            </ul>
          </div>
          <nav aria-label={EMPRESA.nombre}>
            <h2>{EMPRESA.nombre}</h2>
            <ul>
              {secciones.map(({ id, texto }) => <li key={id}><a {...enlaceNav(id)}>{texto}</a></li>)}
            </ul>
          </nav>
          <div className="gsp-footer__contacto">
            <h2>Contacto</h2>
            <dl>
              <div>
                <dt>WhatsApp</dt>
                <dd><a href={whatsapp} {...EXTERNO}>{whatsappVisible}</a></dd>
              </div>
              <div>
                <dt>Teléfono</dt>
                <dd><a href={"tel:+" + soloDigitos(CONTACTO.telefono)}>{CONTACTO.telefono}</a></dd>
              </div>
              <div className="gsp-footer__contacto-linea">
                <dt>Correo</dt>
                <dd><a href={correo}>{CONTACTO.email}</a></dd>
              </div>
              <div className="gsp-footer__contacto-linea">
                <dt>Dirección</dt>
                <dd>{CONTACTO.direccion}</dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="gsp-footer__sociedad">
          <p><span translate="no">{EMPRESA.razonSocial}</span> · RIF {EMPRESA.rif}</p>
          <p translate="no">&copy; {new Date().getFullYear()} {EMPRESA.nombre}</p>
        </div>
      </div>

      <div className="gsp-footer__dico">
        <a href={DICO_URL}>
          <img src="/brand/dico/logo/dico-oscuro-400.webp" alt="DICO" width={400} height={132} />
          <span>para tu negocio</span>
        </a>
      </div>
    </footer>
  );
}
