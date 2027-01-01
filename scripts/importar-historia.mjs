/**
 * Importa el HTML autónomo aprobado sin recompilar el rig ni depender de la
 * worktree de diseño en producción. Ejecutar con la ruta a 08-historia.html.
 */
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Script } from 'node:vm';

const ruta = process.argv[2];
if (!ruta) throw Error('Uso: node scripts/importar-historia.mjs ruta/a/08-historia.html');
const hoja = readFileSync(ruta, 'utf8');
function extraer(desde, hasta) {
  const i = hoja.indexOf(desde);
  const j = hoja.indexOf(hasta, i + desde.length);
  if (i < 0 || j < 0) throw Error('Falta una sección de la lámina: ' + desde);
  return hoja.slice(i, j);
}
const destino = new URL('../public/brand/dico/historia/', import.meta.url);
const escena = extraer('<section class="viaje"', '<section class="franja placa" id="resto"');
const codigo = '// @no-jsx-check\n// Generado por importar-historia.mjs. Incluye SVG y shaders como texto.\n'
  + extraer('const DICO_BASE =', '</script>')
  .replace(/\r\n/g, '\n').replace(/[ \t]+$/gm, '')
  .replace(/^[ \t]+/gm, indent => indent.replaceAll('\t', '  ')).trimEnd()
  .replace(/\}\)\(\);$/, '\n})();') + '\n';
// Validar el script completo sin ejecutar el motor de la lámina.
new Script(codigo, { filename: 'escena.js' });
const version = createHash('sha256').update(codigo).digest('hex').slice(0,12);
const html = extraer('<!DOCTYPE html>', '</style>')
  .replace(/<title>.*?<\/title>/, '<title>Un día con Dico</title>') + `
html,body{margin:0;overflow:hidden;background:#fff}
.viaje{margin:0;height:100dvh}.viaje .fija{height:100dvh}
/* El cierre deja libre el pie de la escena para el aviso de la página. */
.fija:has(#otra.on) :is(.mover,#tiempo,#despues){display:none}
.fija:has(#otra.on) #rumbo{
  inset:max(12px,env(safe-area-inset-top)) 16px auto;
  justify-content:space-between;pointer-events:none
}
.fija:has(#otra.on) #rumbo :is(#antes,#sonido){display:grid;place-items:center;pointer-events:auto}
</style></head><body>
<div class="cab" hidden></div>
<main>${escena}</main>
<div id="resto" tabindex="-1"></div>
<script src="./puente.js"></script>
<script src="./escena.js?v=${version}"></script>
</body></html>`;
mkdirSync(destino, {recursive:true});
writeFileSync(new URL('index.html', destino), html);
writeFileSync(new URL('escena.js', destino), codigo);
