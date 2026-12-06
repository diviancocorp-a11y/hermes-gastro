import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import archivo from './libertad-y-paz.glb?url';

function liberarModelo(modelo) {
  const recursos = new Set();
  modelo?.traverse(({ geometry, material }) => {
    if (geometry) recursos.add(geometry);
    for (const mat of Array.isArray(material) ? material : [material]) {
      if (!mat) continue;
      recursos.add(mat);
      for (const valor of Object.values(mat)) if (valor?.isTexture) recursos.add(valor);
    }
  });
  const mapas = new Set();
  for (const recurso of recursos) {
    if (recurso.isTexture && recurso.source?.data?.close) mapas.add(recurso.source.data);
    recurso.dispose();
  }
  mapas.forEach((mapa) => mapa.close());
}

export function montarEscena(canvas, alMostrar, alFallar) {
  const renderer = new T.WebGLRenderer({ canvas, antialias:true, alpha:true, powerPreference:'low-power' });
  const escena = new T.Scene();
  const camara = new T.OrthographicCamera(-2.3,2.3,3.0,-3.0,.1,65);
  const objetivo = new T.Vector3(0,2.37,0);
  const peticion = new AbortController();
  let modelo, entorno, observador, sombra, luz, inactiva = false;
  let azimut = .025, altura = .36, escala = 1, inicio = null;

  function dibujar() {
    if (!modelo || inactiva) return;
    const radio = 12;
    camara.position.set(radio*Math.sin(azimut)*Math.cos(altura),
      objetivo.y+radio*Math.sin(altura),radio*Math.cos(azimut)*Math.cos(altura));
    camara.lookAt(objetivo);
    camara.zoom = escala;
    camara.updateProjectionMatrix();
    renderer.render(escena,camara);
  }

  function encuadrar() {
    const {width,height}=canvas.getBoundingClientRect();
    if (!width || !height) return;
    const aspecto=width/height, mitad=Math.max(2.91,2.17/aspecto);
    camara.left=-mitad*aspecto; camara.right=mitad*aspecto;
    camara.top=mitad; camara.bottom=-mitad;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,1.65));
    renderer.setSize(width,height,false);
    dibujar();
  }

  function teclado(e) {
    switch(e.key) {
      case 'ArrowLeft': azimut-=Math.PI/12; break;
      case 'ArrowRight': azimut+=Math.PI/12; break;
      case 'ArrowUp': altura=Math.min(1.22,altura+.10); break;
      case 'ArrowDown': altura=Math.max(.045,altura-.10); break;
      case '+': case '=': escala=Math.min(2,escala*1.16); break;
      case '-': escala=Math.max(.80,escala/1.16); break;
      case 'Home': azimut=.025; altura=.36; escala=1; break;
      default: return;
    }
    e.preventDefault(); dibujar();
  }

  function pulsar(e) {
    if (!e.isPrimary || e.button!==0) return;
    inicio={id:e.pointerId,x:e.clientX,y:e.clientY,azimut,altura,giro:false};
  }
  function mover(e) {
    if (!inicio || e.pointerId!==inicio.id) return;
    const dx=e.clientX-inicio.x,dy=e.clientY-inicio.y;
    if (!inicio.giro) {
      if (Math.max(Math.abs(dx),Math.abs(dy))<5) return;
      if (e.pointerType!=='mouse' && Math.abs(dy)>Math.abs(dx)) { inicio=null; return; }
      inicio.giro=true;
      canvas.setPointerCapture(e.pointerId);
    }
    azimut=inicio.azimut-dx*2*Math.PI/Math.max(320,canvas.clientWidth);
    altura=T.MathUtils.clamp(inicio.altura+dy*.004,.045,1.22);
    dibujar();
  }
  function soltar(e) {
    if (!inicio || e.pointerId!==inicio.id) return;
    inicio=null;
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
  }
  function perdido(e) {
    e.preventDefault();
    alFallar();
  }
  function liberar() {
    if (inactiva) return;
    inactiva=true;
    peticion.abort();
    observador?.disconnect();
    canvas.removeEventListener('keydown',teclado);
    canvas.removeEventListener('webglcontextlost',perdido);
    canvas.removeEventListener('pointerdown',pulsar);
    canvas.removeEventListener('pointermove',mover);
    canvas.removeEventListener('pointerup',soltar);
    canvas.removeEventListener('pointercancel',soltar);
    canvas.removeEventListener('lostpointercapture',soltar);
    liberarModelo(modelo); liberarModelo(sombra);
    luz?.shadow.dispose(); entorno?.dispose();
    renderer.dispose();
  }
  async function cargar() {
    const respuesta=await fetch(archivo,{signal:peticion.signal});
    if (!respuesta.ok) throw new Error('Modelo de Libertad y Paz no disponible');
    const datos=await respuesta.arrayBuffer();
    if (inactiva) return;
    const gltf=await new GLTFLoader().parseAsync(datos,'');
    if (inactiva) { liberarModelo(gltf.scene); return; }
    modelo=gltf.scene;
    modelo.traverse((objeto)=>{
      if (!objeto.isMesh) return;
      objeto.castShadow=true; objeto.receiveShadow=true;
    });
    escena.add(modelo);
    dibujar();
    alMostrar();
  }
  try {
    renderer.setClearColor(0,0);
    renderer.outputColorSpace=T.SRGBColorSpace;
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.06;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFShadowMap;
    const sala=new RoomEnvironment(), pmrem=new T.PMREMGenerator(renderer);
    try { entorno=pmrem.fromScene(sala,.035); }
    finally { sala.dispose(); pmrem.dispose(); }
    escena.environment=entorno.texture; escena.environmentIntensity=.52;
    escena.add(new T.HemisphereLight(0xb7d4f3,0x544a42,.37));
    luz=new T.DirectionalLight(0xffc28b,2.55);
    luz.position.set(-3.6,7.8,4); luz.castShadow=true;
    Object.assign(luz.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.2,far:18});
    luz.target.position.copy(objetivo); escena.add(luz,luz.target);
    luz.shadow.mapSize.set(1024,1024); luz.shadow.normalBias=.011; luz.shadow.bias=-.0003;
    const recorte=new T.DirectionalLight(0xa6cfff,2.6);
    recorte.position.set(3,5,-3); escena.add(recorte);
    const reflector = new T.SpotLight(0xffe4af, 9.5, 7, .095, .65, 2);
    reflector.position.set(.10,4.82,3.91);
    reflector.target.position.set(.10,3.59,.052);
    escena.add(reflector, reflector.target);
    const sombraSuave = new T.ShadowMaterial({ opacity: .20, depthWrite: false });
    // Atenuar la sombra antes del borde del encuadre transparente.
    sombraSuave.onBeforeCompile = (shader) => {
      shader.vertexShader = 'varying vec2 posicionSuelo;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nposicionSuelo = position.xy;');
      shader.fragmentShader = 'varying vec2 posicionSuelo;\n' + shader.fragmentShader.replace(
        '#include <tonemapping_fragment>',
        'gl_FragColor.a *= 1.0 - smoothstep(1.75, 2.15, length(posicionSuelo));\n#include <tonemapping_fragment>');
    };
    sombra=new T.Mesh(new T.PlaneGeometry(10,10), sombraSuave);
    sombra.rotation.x=-Math.PI/2; sombra.position.y=-.015;sombra.receiveShadow=true;escena.add(sombra);
    canvas.addEventListener('keydown',teclado);
    canvas.addEventListener('webglcontextlost',perdido);
    canvas.addEventListener('pointerdown',pulsar);
    canvas.addEventListener('pointermove',mover);
    canvas.addEventListener('pointerup',soltar);
    canvas.addEventListener('pointercancel',soltar);
    canvas.addEventListener('lostpointercapture',soltar);
    encuadrar();
    observador=new ResizeObserver(encuadrar);observador.observe(canvas);
    cargar().catch((error)=>{ if (!inactiva) alFallar(error); });
    return {liberar};
  } catch (error) { liberar(); throw error; }
}
