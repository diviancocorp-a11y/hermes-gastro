// Contacto: prepara la consulta para enviarla desde WhatsApp.
import { useEffect, useRef, useState } from "react";
import { SERVICIOS } from "./contenido";
import { OPCION_FAUSTO, OPCION_OTRO, armarTexto, urlWhatsapp } from "./gspContactoUtil";
import "./gsp-contacto-embudo.css";

const MOTIVOS = {
  cotizacion: "Cotizar un servicio",
  evaluacion: "Evaluar un pozo con Fausto Valve",
  consulta: "Hacer otra consulta",
};

const PROYECTOS = {
  cotizacion: ["Servicio", "¿Qué servicio necesitas?"],
  evaluacion: ["Pozo", "Cuéntanos sobre el pozo"],
  consulta: ["Consulta", "¿En qué te podemos ayudar?"],
};

function motivoInicial(servicio) {
  if (servicio === OPCION_FAUSTO) return "evaluacion";
  if (servicio === OPCION_OTRO || SERVICIOS.some((opcion) => opcion.titulo === servicio)) return "cotizacion";
  return "";
}

function Campo({ nombre, etiqueta, valor, cambiar, error, tipo = "text", opcional = false, autoComplete, placeholder, children }) {
  const id = `gsp-${nombre}`;
  const props = {
    id,
    name: nombre,
    value: valor,
    onChange: cambiar,
    required: !opcional,
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? `${id}-e` : undefined,
  };

  return (
    <div className="gsp-embudo-campo">
      <label htmlFor={id}>{etiqueta}{opcional && <small> (opcional)</small>}</label>
      {tipo === "select" ? <select {...props}>{children}</select>
        : tipo === "textarea" ? <textarea {...props} rows={3} placeholder={placeholder} />
          : <input {...props} type={tipo} autoComplete={autoComplete} placeholder={placeholder} />}
      {error && <p className="gsp-embudo-error" id={`${id}-e`}>{error}</p>}
    </div>
  );
}

export default function GspContacto({ numero, servicioInicial = "", titulo = "Contacto", nivel = 2, solicitud, revelar = false, quieto = false }) {
  const [v, setV] = useState({
    nombre: "", empresa: "", telefono: "", correo: "", servicio: servicioInicial,
    pozo: "", evaluacion: "", otroServicio: "", consulta: "",
  });
  const [solicitudAplicada, setSolicitudAplicada] = useState(solicitud);
  const [motivo, setMotivo] = useState(() => motivoInicial(servicioInicial));
  const [paso, setPaso] = useState(motivo ? 2 : 1);
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState("");
  const apertura = useRef(null);
  const abrirPanel = useRef(() => {});
  useEffect(() => {
    const panel = apertura.current;
    const seccion = panel?.parentElement;
    const reducido = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!revelar || quieto || reducido?.matches || !panel?.animate) return undefined;
    const animacion = panel.animate([
      { clipPath: "inset(50% 0 50% 0)" },
      { clipPath: "inset(0% 0 0% 0)" },
    ], { duration: 1000, fill: "both" });
    animacion.pause();
    let abierto = false;
    let cuadro = 0;
    const abrir = () => {
      abierto = true;
      animacion.currentTime = 1000;
    };
    abrirPanel.current = abrir;
    const medir = () => {
      cuadro = 0;
      if (abierto) return;
      if (window.location.hash === "#contacto" || reducido?.matches) { abrir(); return; }
      const alto = window.innerHeight;
      const progreso = Math.min(1, Math.max(0, (alto * 0.95 - seccion.getBoundingClientRect().top) / (alto * 0.55)));
      animacion.currentTime = progreso * 1000;
      if (progreso === 1) abrir();
    };
    const actualizar = () => { if (!cuadro && !abierto) cuadro = requestAnimationFrame(medir); };
    medir();
    window.addEventListener("scroll", actualizar, { passive: true });
    window.addEventListener("resize", actualizar);
    window.addEventListener("hashchange", medir);
    reducido?.addEventListener?.("change", medir);
    return () => {
      cancelAnimationFrame(cuadro);
      animacion.cancel();
      abrirPanel.current = () => {};
      window.removeEventListener("scroll", actualizar);
      window.removeEventListener("resize", actualizar);
      window.removeEventListener("hashchange", medir);
      reducido?.removeEventListener?.("change", medir);
    };
  }, [revelar, quieto]);
  const timer = useRef(null);
  const embudo = useRef(null);
  const focoPendiente = useRef("");
  useEffect(() => () => clearTimeout(timer.current), []);

  if (solicitud !== solicitudAplicada) {
    setSolicitudAplicada(solicitud);
    setV((anterior) => ({ ...anterior, servicio: servicioInicial }));
    setMotivo(motivoInicial(servicioInicial));
    setPaso(2);
    setErrores({});
    setAviso("");
  }

  useEffect(() => {
    if (focoPendiente.current) {
      embudo.current?.querySelector(`#${focoPendiente.current}`)?.focus();
      focoPendiente.current = "";
    }
  }, [paso, errores]);

  const ir = (destino) => {
    focoPendiente.current = "gsp-paso-h";
    setPaso(destino);
    setErrores({});
    setAviso("");
  };

  const cambiar = (nombre) => (e) => {
    const valor = e.target.value;
    setV((anterior) => ({ ...anterior, [nombre]: valor }));
    if (errores[nombre]) setErrores((anterior) => ({ ...anterior, [nombre]: undefined }));
    if (aviso) setAviso("");
  };

  const valorServicio = motivoInicial(v.servicio) === "cotizacion" ? v.servicio : "";
  const mostrarDescripcion = motivo !== "cotizacion" || valorServicio === OPCION_OTRO;
  const descripcion = motivo === "cotizacion" ? "otroServicio" : motivo;
  const campo = (nombre) => ({
    nombre,
    valor: nombre === "servicio" ? valorServicio : v[nombre],
    cambiar: cambiar(nombre),
    error: errores[nombre],
  });

  const enviar = (e) => {
    e.preventDefault();
    if (enviando && paso === 3) return;

    const err = {};
    if (paso === 2) {
      if (motivo === "cotizacion" && !valorServicio) err.servicio = "Selecciona un servicio.";
      if (mostrarDescripcion && motivo !== "evaluacion" && !v[descripcion].trim()) {
        err[descripcion] = "Escribe una breve descripción.";
      }
    } else {
      if (!v.nombre.trim()) err.nombre = "Escribe tu nombre.";
      if (!v.empresa.trim()) err.empresa = "Escribe el nombre de tu empresa.";
      if (!v.correo.trim()) err.correo = "Escribe tu correo.";
      else if (e.currentTarget.elements.correo.validity.typeMismatch) err.correo = "Escribe un correo válido.";
    }

    const primero = Object.keys(err)[0];
    if (primero) {
      focoPendiente.current = `gsp-${primero}`;
      setErrores(err);
      return;
    }
    if (paso === 2) {
      ir(3);
      return;
    }

    const mensaje = [
      motivo === "evaluacion" ? "Quiero solicitar una evaluación de pozo." : "",
      motivo === "evaluacion" && v.pozo.trim() ? `Pozo: ${v.pozo.trim()}` : "",
      mostrarDescripcion ? v[descripcion].trim() : "",
    ].filter(Boolean).join("\n");
    const destino = motivo === "evaluacion" ? OPCION_FAUSTO : valorServicio;
    const url = urlWhatsapp(numero, armarTexto({
      ...v, servicio: motivo === "consulta" ? OPCION_OTRO : destino, mensaje,
    }));
    setEnviando(true);
    window.open(url, "_blank", "noopener,noreferrer");
    setAviso(url);
    timer.current = setTimeout(() => setEnviando(false), 3000);
  };

  const H = `h${nivel}`;
  const H2 = `h${Math.min(nivel + 1, 6)}`;
  const [etapa, pregunta] = paso === 1 ? ["Motivo", "¿Qué necesitas resolver?"]
    : paso === 2 ? PROYECTOS[motivo] : ["Datos de contacto", "¿Cómo te contactamos?"];

  return (
    <section className={revelar ? "cp-root gsp-contacto gsp-contacto-embudo gsp-contacto--apertura" : "cp-root gsp-contacto gsp-contacto-embudo"} id="contacto" aria-labelledby="contacto-h" onFocusCapture={() => abrirPanel.current()} onPointerDownCapture={() => abrirPanel.current()}>
      <div className="gsp-contacto__apertura" ref={apertura}>
      <div className="gsp-wrap gsp-contacto-layout">
        <div className="gsp-contacto__datos">
          <H id="contacto-h" className="gsp-h2" tabIndex={-1}>{titulo === "Contacto" ? "Hablemos de tu operación" : titulo}</H>
          <p className="gsp-datos__lead">Cuéntanos qué servicio necesitas o solicita una evaluación de tu pozo.</p>
          <a className="gsp-btn gsp-btn--tinta" href={`https://wa.me/${numero}`} target="_blank" rel="noopener noreferrer">
            Escríbenos por WhatsApp
          </a>
        </div>
        <div className="gsp-embudo" ref={embudo}>
          <div className="gsp-embudo-etapa" id="gsp-paso">
            <span>{etapa}</span><span>Paso {paso} de 3</span>
          </div>
          <div className="gsp-embudo-progreso" aria-hidden="true">
            {[1, 2, 3].map((n) => <span key={n} className={n <= paso ? "gsp-embudo-completado" : undefined} />)}
          </div>
          <H2 id="gsp-paso-h" tabIndex={-1} aria-describedby="gsp-paso">{pregunta}</H2>
          {paso === 1 ? (
            <div className="gsp-embudo-opciones">
              {Object.entries(MOTIVOS).map(([clave, texto]) => (
                <button
                  key={clave} id={`gsp-motivo-${clave}`} type="button" className="gsp-embudo-opcion"
                  onClick={() => { setMotivo(clave); ir(2); }}
                >
                  {texto}<span className="gsp-embudo-flecha" aria-hidden="true" />
                </button>
              ))}
            </div>
          ) : (
            <form onSubmit={enviar} noValidate aria-labelledby="gsp-paso-h">
              {paso === 2 ? (
                <>
                  {motivo === "cotizacion" && (
                    <Campo {...campo("servicio")} etiqueta="Servicio de interés" tipo="select">
                      <option value="" disabled>Selecciona un servicio</option>
                      {SERVICIOS.map((s) => <option key={s.slug} value={s.titulo}>{s.titulo}</option>)}
                      <option value={OPCION_OTRO}>{OPCION_OTRO}</option>
                    </Campo>
                  )}
                  {motivo === "evaluacion" && (
                    <Campo {...campo("pozo")} etiqueta="Ubicación o identificación del pozo" placeholder="Por ejemplo, nombre del pozo o ubicación" opcional />
                  )}
                  {mostrarDescripcion && (
                    <Campo
                      {...campo(descripcion)}
                      etiqueta={motivo === "evaluacion" ? "¿Qué necesitas evaluar en el pozo?" : "Descripción de la consulta"}
                      tipo="textarea" opcional={motivo === "evaluacion"}
                      placeholder={motivo === "evaluacion" ? "Por ejemplo, qué problema observas en el pozo" : "Describe brevemente qué necesitas."}
                    />
                  )}
                </>
              ) : (
                <div className="gsp-embudo-datos">
                  <Campo {...campo("nombre")} etiqueta="Nombre" autoComplete="name" />
                  <Campo {...campo("empresa")} etiqueta="Empresa" autoComplete="organization" />
                  <Campo {...campo("telefono")} etiqueta="Número de teléfono" tipo="tel" autoComplete="tel" opcional />
                  <Campo {...campo("correo")} etiqueta="Correo" tipo="email" autoComplete="email" />
                </div>
              )}
              {paso === 3 && <p className="gsp-embudo-ayuda">Podrás revisar y enviar tu mensaje en WhatsApp.</p>}
              <div className="gsp-embudo-acciones">
                <button type="submit" className="gsp-btn gsp-btn--verde" aria-disabled={paso === 3 && enviando}>
                  {paso === 2 ? "Continuar" : "Abrir WhatsApp"}
                </button>
                <button type="button" className="gsp-embudo-atras" onClick={() => ir(paso - 1)}>Atrás</button>
              </div>
              <div className="gsp-embudo-aviso" role="status">
                {aviso && <a href={aviso} target="_blank" rel="noopener noreferrer">Si WhatsApp no se abrió, abre el mensaje aquí.</a>}
              </div>
            </form>
          )}
        </div>
      </div>
      </div>
    </section>
  );
}
