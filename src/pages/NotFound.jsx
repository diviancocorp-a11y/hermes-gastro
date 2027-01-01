// src/pages/NotFound.jsx
// La misma 404 que public/404.html, para las rutas que el router descarta sin
// recargar o que solo existen en otro host (/terminos en un tenant).
// Basada en "Page Not Found" de @minhxthanh (21st.dev), licencia MIT.
//
// ATENCION: el GIF no es parte del codigo MIT. Es obra de un tercero (el mismo
// archivo del shot 2083086 de Dribbble) servida desde cdn.21st.dev; Ricky lo
// aprobo el 24/dic/2026. Si no carga, la pagina queda solo con texto.
import { Suspense, useState } from "react";
import { getTenantSlugSync } from "../lib/activeTenant";
import { lazyReload } from "../lib/lazyReload";

const NoEncontradaCdm = lazyReload(() => import("../catalog-pro/plantillas/cdm/NoEncontradaCdm"));

const CAVEMAN_GIF = "https://cdn.21st.dev/assets/mirror/35/354f63f88b57aceea4536df0c0cff0c3592aa46fe887ff910751fefc12f3e76c.gif";

const CSS = `
.nf{min-height:100svh;display:flex;align-items:center;justify-content:center;padding:var(--dico-espacio-6) var(--dico-espacio-4);box-sizing:border-box;text-align:center;background:var(--dico-placa);color:var(--dico-texto);font:var(--dico-letra-texto-celular)}
.nf-box{position:relative;width:100%;max-width:760px}
.nf-gif{position:relative;height:250px}
.nf-gif img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.nf h1{position:relative;margin:0;padding-top:var(--dico-espacio-6);font:var(--dico-letra-portada-celular)}
.nf-txt{position:relative;margin-top:-50px}
.nf h2{margin:0 0 var(--dico-espacio-4);font:var(--dico-letra-subtitulo-celular)}
.nf p{margin:0 0 var(--dico-espacio-6);color:var(--dico-suave)}
.nf-btn{display:inline-flex;align-items:center;min-height:var(--dico-toque);padding:var(--dico-espacio-3) var(--dico-espacio-6);border-radius:var(--dico-radio-2);background:var(--dico-accion);color:var(--dico-sobre-accion);text-decoration:none;font:var(--dico-letra-boton-celular)}
.nf-btn:hover{background:var(--dico-texto);color:var(--dico-accion)}
.nf-btn:focus-visible{outline:3px solid var(--dico-enlace);outline-offset:3px}
.nf--sin-gif .nf-gif{height:auto}
.nf--sin-gif .nf-txt{margin-top:var(--dico-espacio-6)}
@media(min-width:640px){.nf-gif{height:350px}.nf h1{padding-top:var(--dico-espacio-8)}}
@media(min-width:768px){.nf-gif{height:400px}.nf{font:var(--dico-letra-texto-escritorio)}.nf h1{font:var(--dico-letra-portada-escritorio)}.nf h2{font:var(--dico-letra-subtitulo-escritorio)}.nf-btn{font:var(--dico-letra-boton-escritorio)}}
`;

// CDM tiene identidad propia. Su version sin app esta en public/404.html.
export default function NotFound() {
  if (getTenantSlugSync() === "cdm") return <Suspense fallback={null}><NoEncontradaCdm /></Suspense>;
  return <NoEncontradaGeneral />;
}

function NoEncontradaGeneral() {
  const [sinGif, setSinGif] = useState(false);

  return (
    <section className={sinGif ? "nf dico-light nf--sin-gif" : "nf dico-light"}>
      <style>{CSS}</style>
      <div className="nf-box">
        <div className="nf-gif">
          {!sinGif && <img src={CAVEMAN_GIF} alt="" onError={() => setSinGif(true)} />}
          <h1>404</h1>
        </div>
        <div className="nf-txt">
          <h2>Parece que te perdiste</h2>
          <p>La página que buscas no está disponible.</p>
          <a className="nf-btn" href="/">Volver al inicio</a>
        </div>
      </div>
    </section>
  );
}
