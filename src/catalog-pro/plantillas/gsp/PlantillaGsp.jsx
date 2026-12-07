// src/catalog-pro/plantillas/gsp/PlantillaGsp.jsx
// Plantilla exclusiva `gsp` (GSP Tecnole): web de servicios de una pagina, con
// vista de detalle por servicio en `?servicio=<slug>`. Sin carrito ni precios.
// Todo el contenido sale de ./contenido.js. Solo se carga via import() dinamico.
import { useCallback, useEffect, useRef, useState } from "react";
import "./gsp.css";
import "./gsp-landing-aprobada.css";
import "./gsp-ficha-servicio.css";
import "./gsp-movimiento.css";
import useMovimientoGsp from "./useMovimientoGsp";
import GspServicios from "./GspServicios";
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
import { applyTenantHead } from "../../../lib/tenantHead";

const FICHA_FAUSTO = "ficha-fausto";

// Icono de la pestania (emblema del logo) y del "Agregar a inicio": los genera scripts/generar-og-tenants.mjs.
const ICONO_SVG = "/brand/gsp/icono.svg";
const ICONO_512 = "/brand/gsp/icono-512.png";
const HEAD_SELECTORS = ['meta[name="description"]', 'meta[name="theme-color"]', 'link[rel="icon"]', 'link[rel="apple-touch-icon"]', 'link[rel="manifest"]'];

// "rgb(20, 26, 23)" -> "#141a17" para theme-color. Sin CSS cargado (tests) devuelve undefined.
function colorAHex(css) {
  const m = /^rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(css || "");
  return m ? `#${[m[1], m[2], m[3]].map((n) => Number(n).toString(16).padStart(2, "0")).join("")}` : undefined;
}

const NAV = [
  { id: "equipo", texto: "Quiénes somos" },
  { id: "servicios", texto: "Servicios" },
  { id: "fausto", texto: "Fausto Valve" },
];

function leerSlug() {
  try {
    const s = new URLSearchParams(window.location.search).get("servicio");
    return s === FICHA_FAUSTO || SERVICIOS.some((x) => x.slug === s) ? s : null;
  } catch { return null; }
}

// Misma ruta y mismos parametros (ej. ?tenant=), cambiando solo `servicio`.
function urlCon(slug, ancla, interes = "") {
  const p = new URLSearchParams(window.location.search);
  if (slug) p.set("servicio", slug); else p.delete("servicio");
  if (interes) p.set("interes", interes); else p.delete("interes");
  const q = p.toString();
  return `${window.location.pathname}${q ? `?${q}` : ""}${ancla ? `#${ancla}` : ""}`;
}

function leerInteres() {
  const interes = new URLSearchParams(window.location.search).get("interes");
  return interes === "fausto" ? OPCION_FAUSTO : SERVICIOS.find((s) => s.slug === interes)?.titulo ?? "";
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
  const [solicitudContacto, setSolicitudContacto] = useState(() => ({ servicio: leerInteres() }));
  const [menu, setMenu] = useState(false);
  const { quieto, alternar } = usePausarAnimaciones();
  const [enIntro, setEnIntro] = useState(() => !quieto && puedeAnimarIntro());
  const finalizarIntro = useCallback(() => setEnIntro(false), []);
  const pendiente = useRef(window.location.hash ? { ancla: window.location.hash.slice(1) } : null);
  const tituloRef = useRef(null);
  const numero = numeroWhatsapp(settings?.whatsapp, CONTACTO.whatsapp);
  const musica = settings?.catalog_music !== false;
  const headerRef = useRef(null);
  const menuBtnRef = useRef(null);
  const tituloBase = useRef(typeof document !== "undefined" ? document.title : "");
  const headRef = useRef(null);
  useMovimientoGsp(headRef, { quieto, enIntro, clave: slug ?? null });

  // Atras / adelante del navegador.
  useEffect(() => {
    const alVolver = () => {
      pendiente.current = { ancla: window.location.hash.slice(1) };
      setRuta({ slug: leerSlug() });
      const servicio = leerInteres();
      if (servicio) setSolicitudContacto((anterior) => anterior.servicio === servicio ? anterior : { servicio });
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

  // Head de la pestania: descripcion, icono y color de GSP en vez de los de Dico (como CDM).
  // Va ANTES del efecto del titulo: el titulo no se toca aca (lo maneja el efecto de abajo con
  // tituloBase), y asi en el desmontaje este restaura primero y el del titulo deja el base.
  useEffect(() => {
    const titulo = document.title;
    const guardados = HEAD_SELECTORS.map((selector) => ({ selector, nodos: [...document.head.querySelectorAll(selector)].map((n) => n.cloneNode(true)) }));
    const tema = document.body.getAttribute("data-cp-theme");
    const listo = document.body.getAttribute("data-cp-theme-listo");
    let temaCache;
    try { temaCache = localStorage.getItem("cp_theme"); } catch { /* Sin almacenamiento local. */ }
    applyTenantHead({
      biz_name: settings?.biz_name || EMPRESA.nombre,
      slogan: settings?.slogan,
      description: EMPRESA.bajada,
      logo_color: colorAHex(headRef.current && getComputedStyle(headRef.current).backgroundColor),
      logo_url: ICONO_512,
      favicon_url: ICONO_SVG,
      // El tema que ya tiene el body: applyTenantHead siempre aplica uno y sin esto forzaria "ambar".
      catalog_theme: tema,
      __slug: "gsptecnole",
    });
    document.title = titulo;
    return () => {
      guardados.forEach(({ selector, nodos }) => {
        document.head.querySelectorAll(selector).forEach((n) => n.remove());
        nodos.forEach((n) => document.head.appendChild(n));
      });
      for (const [atributo, valor] of [["data-cp-theme", tema], ["data-cp-theme-listo", listo]]) {
        if (valor === null) document.body.removeAttribute(atributo);
        else document.body.setAttribute(atributo, valor);
      }
      try {
        if (temaCache == null) localStorage.removeItem("cp_theme");
        else localStorage.setItem("cp_theme", temaCache);
      } catch { /* Sin almacenamiento local. */ }
    };
    // Una sola vez: el head es de la marca, no cambia con la ruta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  const navegar = useCallback((nuevo, ancla = null, interes = "") => {
    window.history.pushState({}, "", urlCon(nuevo, ancla, interes));
    pendiente.current = { ancla };
    finalizarIntro();
    setRuta({ slug: nuevo });
    if (interes) setSolicitudContacto({ servicio: leerInteres() });
    setMenu(false);
  }, [finalizarIntro]);

  const alClicServicio = (destino, ancla = null, interes = "") => (e) => {
    if (!esClicNormal(e)) return;
    e.preventDefault();
    navegar(destino, ancla, interes);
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

  const evaluacion = { href: urlCon(null, "contacto", "fausto"), onClick: alClicServicio(null, "contacto", "fausto") };
  const ficha = { href: urlCon(FICHA_FAUSTO), onClick: alClicServicio(FICHA_FAUSTO) };

  return (
    <div ref={headRef} className={quieto ? "cp-root plantilla-gsp gsp-quieto" : "cp-root plantilla-gsp"}>
      <a className="gsp-salto" href="#gsp-principal" hidden={enIntro}>Saltar al contenido</a>
      <header className={enIntro ? "gsp-header gsp-header--intro" : "gsp-header"} inert={enIntro}>
        <div className="gsp-wrap gsp-header__fila" ref={headerRef}>
          <a className="gsp-logo" href={urlCon(null)} onClick={alClicLogo} aria-label={`${EMPRESA.nombre}, inicio`}>
            <Foto nombre="logo-gsp" prioridad alt="" />
          </a>
          <div className="gsp-header__acciones">
            <button
              type="button" className="gsp-menu-btn" ref={menuBtnRef} aria-label={menu ? "Cerrar" : "Menú"} aria-expanded={menu} aria-controls="gsp-nav"
              onClick={() => setMenu((m) => !m)}
            >
              <svg className="gsp-menu-btn__icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                <path d={menu ? "m6 6 12 12M6 18 18 6" : "M4 8h16M4 16h16"} />
              </svg>
            </button>
            <nav id="gsp-nav" className={menu ? "gsp-nav gsp-nav--abierto" : "gsp-nav"} aria-label="Principal">
              <ul>
                {NAV.map(({ id, texto }) => (
                  <li key={id}><a {...enlaceNav(id)}>{texto}</a></li>
                ))}
              </ul>
              <a className="gsp-btn gsp-btn--linea gsp-nav__cta" {...enlaceNav("contacto")}>Contacto</a>
            </nav>
            <GspPreferencias musica={musica} quieto={quieto} alternarAnimaciones={alternar} />
          </div>
        </div>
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
              <section id="equipo" className="cp-root gsp-equipo" aria-labelledby="equipo-h">
                <div className="gsp-wrap">
                  <div className="gsp-equipo__presentacion">
                    <div>
                      <p className="gsp-editorial__etiqueta">Quiénes somos</p>
                      <h2 id="equipo-h" tabIndex={-1} className="gsp-h2">Especialistas en producción de pozos</h2>
                      <p className="gsp-equipo__bajada">{EMPRESA.presentacion}</p>
                    </div>
                    <Foto nombre="equipo-gsp" className="gsp-equipo__foto" />
                  </div>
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

              <GspServicios quieto={quieto}
                enlaceDetalle={(id) => ({ href: urlCon(id), onClick: alClicServicio(id) })}
              />
              <GspFausto quieto={quieto} evaluacion={evaluacion} ficha={ficha} prioridadFoto={window.location.hash === "#fausto"} />

              <GspContacto numero={numero} servicioInicial={solicitudContacto.servicio} solicitud={solicitudContacto} revelar quieto={quieto} />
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
      <article className="cp-root gsp-detalle" aria-labelledby="gsp-h1">
        <div className="gsp-wrap">
          <a className="gsp-volver" href={urlCon(null, "servicios")} onClick={alClic(null, "servicios")}>Volver a todos los servicios</a>
          <div className="gsp-detalle__grid">
            <div className="gsp-detalle__texto">
              <h1 id="gsp-h1" ref={tituloRef} tabIndex={-1}>{servicio.titulo}</h1>
              {servicio.detalle.map((t) => <p key={t}>{t}</p>)}
              <a className="gsp-btn gsp-btn--verde" href={urlCon(servicio.slug, "contacto", servicio.slug)} onClick={alClic(servicio.slug, "contacto", servicio.slug)}>Contactar por este servicio</a>
            </div>
            <Foto nombre={servicio.imagen} prioridad />
          </div>
          <div className="gsp-servicio-ficha">
            {servicio.imagenTecnica && (
              <figure className="gsp-servicio-ficha__equipo">
                <Foto nombre={servicio.imagenTecnica} />
                <figcaption>{servicio.imagenTecnicaPie}</figcaption>
              </figure>
            )}
            {servicio.ficha.map((seccion, indice) => (
              <section className="gsp-servicio-ficha__seccion" key={seccion.titulo} aria-labelledby={`gsp-servicio-seccion-${indice}`}>
                <h2 id={`gsp-servicio-seccion-${indice}`}>{seccion.titulo}</h2>
                <div>
                  {seccion.parrafos?.map((texto) => <p key={texto}>{texto}</p>)}
                  {seccion.puntos && <ul>{seccion.puntos.map((texto) => <li key={texto}>{texto}</li>)}</ul>}
                </div>
              </section>
            ))}
            <a className="gsp-btn gsp-btn--verde" href={urlCon(servicio.slug, "contacto", servicio.slug)} onClick={alClic(servicio.slug, "contacto", servicio.slug)}>Consultar la aplicación en mi pozo</a>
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
