// src/catalog-pro/plantillas/gsp/PlantillaGsp.jsx
// Plantilla exclusiva `gsp` (GSP Tecnole): web de servicios de una pagina, con
// vista de detalle por servicio en `?servicio=<slug>`. Sin carrito ni precios.
// Todo el contenido sale de ./contenido.js. Solo se carga via import() dinamico.
import { useCallback, useEffect, useRef, useState } from "react";
import "./gsp.css";
import usePausarAnimaciones, { prefiereMenosMovimiento } from "../usePausarAnimaciones";
import { CONTACTO, EMPRESA, EQUIPO, SERVICIOS } from "./contenido";
import { Foto } from "./GspPartes";
import GspFausto from "./GspFausto";
import GspFichaFausto from "./GspFichaFausto";
import GspHeroPozo, { CLAVE_INTRO_VISTA, VIDEO_HERO } from "./GspHeroPozo";
import GspContacto from "./GspContacto";
import GspFooter from "./GspFooter";
import GspPreferencias from "./GspPreferencias";
import { numeroWhatsapp, OPCION_FAUSTO } from "./gspContactoUtil";

const FICHA_FAUSTO = "ficha-fausto";

const NAV = [
  { id: "fausto", texto: "Fausto Valve" },
  { id: "servicios", texto: "Servicios" },
  { id: "equipo", texto: "Equipo" },
];
const NAV_HEADER = [...NAV, { id: "contacto", texto: "Contacto" }];

function leerSlug() {
  try {
    const s = new URLSearchParams(window.location.search).get("servicio");
    return s === FICHA_FAUSTO || SERVICIOS.some((x) => x.slug === s) ? s : null;
  } catch { return null; }
}

// Misma ruta y mismos parametros (ej. ?tenant=), cambiando solo `servicio`.
function urlCon(slug, ancla, interesFausto = false) {
  const p = new URLSearchParams(window.location.search);
  if (slug) p.set("servicio", slug); else p.delete("servicio");
  if (interesFausto) p.set("interes", "fausto"); else p.delete("interes");
  const q = p.toString();
  return `${window.location.pathname}${q ? `?${q}` : ""}${ancla ? `#${ancla}` : ""}`;
}

function leerInteres() {
  return new URLSearchParams(window.location.search).get("interes") === "fausto" ? OPCION_FAUSTO : "";
}

// La intro del hero (video que se reproduce solo) corre solo si la carga entra arriba de todo, en el
// inicio, sin #ancla, con movimiento permitido y una sola vez por sesion.
function introVista() {
  try { return window.sessionStorage.getItem(CLAVE_INTRO_VISTA) === "1"; } catch { return false; }
}

function puedeAnimarIntro() {
  try {
    if (leerSlug() || window.location.hash || window.scrollY > 2) return false;
    if (prefiereMenosMovimiento()) return false;
    return Boolean(VIDEO_HERO && !introVista());
  } catch { return false; }
}

const esClicNormal = (e) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

export default function PlantillaGsp({ settings = {} }) {
  const [ruta, setRuta] = useState(() => ({ slug: leerSlug() }));
  const { slug } = ruta;
  const [servicioContacto, setServicioContacto] = useState(leerInteres);
  const [menu, setMenu] = useState(false);
  const { quieto, alternar } = usePausarAnimaciones();
  const [enIntro, setEnIntro] = useState(() => !quieto && puedeAnimarIntro());
  const finalizarIntro = useCallback(() => setEnIntro(false), []);
  const alternarAnimaciones = () => {
    alternar();
    if (enIntro) finalizarIntro();
  };
  const pendiente = useRef(window.location.hash ? { ancla: window.location.hash.slice(1) } : null);
  const tituloRef = useRef(null);
  const numero = numeroWhatsapp(settings?.whatsapp, CONTACTO.whatsapp);
  const musica = settings?.catalog_music !== false;
  const headerRef = useRef(null);
  const menuBtnRef = useRef(null);
  const tituloBase = useRef(typeof document !== "undefined" ? document.title : "");

  // Atras / adelante del navegador.
  useEffect(() => {
    const alVolver = () => {
      pendiente.current = { ancla: window.location.hash.slice(1) };
      setRuta({ slug: leerSlug() });
      setServicioContacto(leerInteres());
      finalizarIntro();
      setMenu(false);
    };
    window.addEventListener("popstate", alVolver);
    // El ancla puede llegar mientras el documento esta fijo. Se desplaza tras liberar el bloqueo.
    if (enIntro) window.addEventListener("hashchange", alVolver);
    return () => {
      window.removeEventListener("popstate", alVolver);
      if (enIntro) window.removeEventListener("hashchange", alVolver);
    };
  }, [enIntro, finalizarIntro]);

  // Titulo del documento: el del detalle, y el de antes al volver.
  useEffect(() => {
    const base = tituloBase.current;
    const s = slug ? SERVICIOS.find((x) => x.slug === slug) : null;
    document.title = slug === FICHA_FAUSTO ? `Ficha técnica de Fausto Valve — ${EMPRESA.nombre}` : s ? `${s.titulo} — ${EMPRESA.nombre}` : base;
    return () => { document.title = base; };
  }, [slug]);

  // Menu movil: Escape cierra y devuelve el foco al boton; clic o foco fuera del header lo cierra.
  useEffect(() => {
    if (!menu) return undefined;
    const alTecla = (e) => {
      if (e.key !== "Escape") return;
      setMenu(false);
      menuBtnRef.current?.focus();
    };
    const alClicFuera = (e) => { if (headerRef.current && !headerRef.current.contains(e.target)) setMenu(false); };
    const alFoco = (e) => { if (headerRef.current && !headerRef.current.contains(e.target)) setMenu(false); };
    document.addEventListener("keydown", alTecla);
    document.addEventListener("pointerdown", alClicFuera);
    document.addEventListener("focusin", alFoco);
    return () => {
      document.removeEventListener("keydown", alTecla);
      document.removeEventListener("pointerdown", alClicFuera);
      document.removeEventListener("focusin", alFoco);
    };
  }, [menu]);

  // Tras navegar: scroll al destino y foco al encabezado correspondiente.
  useEffect(() => {
    const p = pendiente.current;
    if (!p) return;
    pendiente.current = null;
    const destino = p.ancla ? document.getElementById(p.ancla) : null;
    if (destino) {
      destino.scrollIntoView?.();
      document.getElementById(`${p.ancla}-h`)?.focus({ preventScroll: true });
    } else {
      try { window.scrollTo(0, 0); } catch { /* jsdom */ }
      tituloRef.current?.focus({ preventScroll: true });
    }
  }, [ruta]);

  const navegar = useCallback((nuevo, ancla = null, interesFausto = false) => {
    window.history.pushState({}, "", urlCon(nuevo, ancla, interesFausto));
    pendiente.current = { ancla };
    finalizarIntro();
    setRuta({ slug: nuevo });
    if (interesFausto) setServicioContacto(OPCION_FAUSTO);
    setMenu(false);
  }, [finalizarIntro]);

  const alClicServicio = (destino, ancla = null, interesFausto = false) => (e) => {
    if (!esClicNormal(e)) return;
    e.preventDefault();
    navegar(destino, ancla, interesFausto);
  };

  // Logo: en el inicio solo sube; en el detalle vuelve al inicio.
  const alClicLogo = (e) => {
    if (!esClicNormal(e)) return;
    e.preventDefault();
    setMenu(false);
    if (!slug) {
      try { window.scrollTo(0, 0); } catch { /* jsdom */ }
      return;
    }
    navegar(null);
  };

  const alClicNav = (id) => (e) => {
    if (!esClicNormal(e)) return;
    e.preventDefault();
    navegar(null, id);
  };
  const enlaceNav = (id) => ({ href: urlCon(null, id), onClick: alClicNav(id) });

  const servicio = slug ? SERVICIOS.find((s) => s.slug === slug) : null;

  const evaluacion = { href: urlCon(null, "contacto", true), onClick: alClicServicio(null, "contacto", true) };
  const ficha = { href: urlCon(FICHA_FAUSTO), onClick: alClicServicio(FICHA_FAUSTO) };

  return (
    <div className={quieto ? "cp-root plantilla-gsp gsp-quieto" : "cp-root plantilla-gsp"}>
      <a className="gsp-salto" href="#gsp-principal" hidden={enIntro}>Saltar al contenido</a>
      <header className={enIntro ? "gsp-header gsp-header--intro" : "gsp-header"}>
        <div className="gsp-wrap gsp-header__fila" ref={headerRef}>
          <a className="gsp-logo" href={urlCon(null)} onClick={alClicLogo} inert={enIntro} aria-label={`${EMPRESA.nombre}, inicio`}>
            <Foto nombre="logo-gsp-blanco" prioridad alt="" />
          </a>
          <div className="gsp-header__acciones">
            <button
              type="button" className="gsp-menu-btn" ref={menuBtnRef} aria-expanded={menu} aria-controls="gsp-nav"
              inert={enIntro} onClick={() => setMenu((m) => !m)}
            >
              {menu ? "Cerrar" : "Menú"}
            </button>
            <nav id="gsp-nav" className={menu ? "gsp-nav gsp-nav--abierto" : "gsp-nav"} aria-label="Principal" inert={enIntro}>
              <ul>
                {NAV_HEADER.map(({ id, texto }) => (
                  <li key={id}><a {...enlaceNav(id)}>{texto}</a></li>
                ))}
              </ul>
              <a className="gsp-btn gsp-btn--verde gsp-nav__cta" href={`https://wa.me/${numero}`} target="_blank" rel="noopener noreferrer">
                Escríbanos por WhatsApp
              </a>
            </nav>
          </div>
        </div>
        <GspPreferencias musica={musica} quieto={quieto} alternarAnimaciones={alternarAnimaciones} />
      </header>

      <div id="gsp-principal" tabIndex={enIntro ? undefined : -1}>
        {slug === FICHA_FAUSTO ? (
          <GspFichaFausto
            tituloRef={tituloRef}
            volver={{ href: urlCon(null, "fausto"), onClick: alClicServicio(null, "fausto") }}
            evaluacion={evaluacion}
          />
        ) : servicio ? (
          <DetalleServicio servicio={servicio} tituloRef={tituloRef} alClic={alClicServicio} numero={numero} />
        ) : (
          <>
            <GspHeroPozo enIntro={enIntro} finalizarIntro={finalizarIntro} tituloRef={tituloRef} />
            <div inert={enIntro}>
              <GspFausto evaluacion={evaluacion} ficha={ficha} prioridadFoto={window.location.hash === "#fausto"} />

              <div className="gsp-franja">
                <Foto nombre="campo-operario" />
              </div>

              <section id="servicios" className="gsp-servicios" aria-labelledby="servicios-h">
                <div className="gsp-wrap">
                  <h2 id="servicios-h" tabIndex={-1} className="gsp-h2">Servicios</h2>
                  <ul className="gsp-servicios__lista">
                    {SERVICIOS.map((s) => (
                      <li key={s.slug} className="gsp-servicio">
                        <Foto nombre={s.imagen} />
                        <div className="gsp-servicio__texto">
                          <h3>
                            <a href={urlCon(s.slug)} onClick={alClicServicio(s.slug)}>{s.titulo}</a>
                          </h3>
                          <p>{s.resumen}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>

              <section id="equipo" className="gsp-equipo" aria-labelledby="equipo-h">
                <div className="gsp-wrap">
                  <h2 id="equipo-h" tabIndex={-1} className="gsp-h2">Equipo</h2>
                  <Foto nombre="equipo-gsp" className="gsp-equipo__foto" />
                  <ul className="gsp-equipo__lista">
                    {EQUIPO.map((p) => (
                      <li key={p.nombre}>
                        <Foto nombre={p.foto} className="gsp-retrato" alt="" />
                        <div>
                          <h3>{p.nombre}</h3>
                          <p className="gsp-equipo__cargo">{p.cargo}</p>
                          <p>{p.texto}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>

              <GspContacto numero={numero} servicio={servicioContacto} alCambiarServicio={setServicioContacto} />
            </div>
          </>
        )}
      </div>

      <GspFooter enIntro={enIntro} numero={numero} secciones={NAV} enlaceNav={enlaceNav} ficha={ficha} />
    </div>
  );
}

function DetalleServicio({ servicio, tituloRef, alClic, numero }) {
  const otros = SERVICIOS.filter((s) => s.slug !== servicio.slug);
  return (
    <>
      <article className="gsp-detalle" aria-labelledby="gsp-h1">
        <div className="gsp-wrap">
          <a className="gsp-volver" href={urlCon(null, "servicios")} onClick={alClic(null, "servicios")}>Volver a todos los servicios</a>
          <div className="gsp-detalle__grid">
            <div className="gsp-detalle__texto">
              <h1 id="gsp-h1" ref={tituloRef} tabIndex={-1}>{servicio.titulo}</h1>
              {servicio.detalle.map((t) => <p key={t}>{t}</p>)}
              <a className="gsp-btn gsp-btn--verde" href="#contacto">Contactar por este servicio</a>
            </div>
            <Foto nombre={servicio.imagen} prioridad />
          </div>
        </div>
      </article>
      <section className="gsp-otros" aria-labelledby="otros-h">
        <div className="gsp-wrap">
          <h2 id="otros-h" className="gsp-h2">Otros servicios</h2>
          <ul className="gsp-otros__lista">
            {otros.map((s) => (
              <li key={s.slug}><a href={urlCon(s.slug)} onClick={alClic(s.slug)}>{s.titulo}</a></li>
            ))}
          </ul>
        </div>
      </section>
      <GspContacto key={servicio.slug} numero={numero} servicioInicial={servicio.titulo} titulo={`Consultar por ${servicio.titulo}`} />
    </>
  );
}
