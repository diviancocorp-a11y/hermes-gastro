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
.nf{min-height:100svh;display:flex;align-items:center;justify-content:center;padding:24px 16px;box-sizing:border-box;text-align:center;background:#fff;color:#000;font-family:Georgia,"Times New Roman",serif}
.nf-box{position:relative;width:100%;max-width:760px}
.nf-gif{position:relative;height:250px}
.nf-gif img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.nf h1{position:relative;margin:0;padding-top:24px;font:400 60px/1 Georgia,"Times New Roman",serif;color:#000}
.nf-txt{position:relative;margin-top:-50px}
.nf h2{margin:0 0 16px;font:700 24px/1.2 Georgia,"Times New Roman",serif;color:#000}
.nf p{margin:0 0 24px;font-size:17px}
.nf-btn{display:inline-block;margin:20px 0;padding:11px 22px;border-radius:6px;background:#16a34a;color:#fff;text-decoration:none;font:600 15px system-ui,-apple-system,"Segoe UI",sans-serif}
.nf-btn:hover{background:#15803d}
.nf-btn:focus-visible{outline:3px solid #000;outline-offset:3px}
.nf--sin-gif .nf-gif{height:auto}
.nf--sin-gif .nf-txt{margin-top:20px}
@media(min-width:640px){.nf-gif{height:350px}.nf h1{font-size:72px;padding-top:32px}.nf h2{font-size:30px}}
@media(min-width:768px){.nf-gif{height:400px}.nf h1{font-size:96px}}
`;

// CDM tiene identidad propia. Su version sin app esta en public/404.html.
export default function NotFound() {
  if (getTenantSlugSync() === "cdm") return <Suspense fallback={null}><NoEncontradaCdm /></Suspense>;
  return <NoEncontradaGeneral />;
}

function NoEncontradaGeneral() {
  const [sinGif, setSinGif] = useState(false);

  return (
    <section className={sinGif ? "nf nf--sin-gif" : "nf"}>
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
