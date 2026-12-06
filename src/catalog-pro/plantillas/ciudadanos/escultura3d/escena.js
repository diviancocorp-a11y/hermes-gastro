import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { crearModelo } from './modelo';

export function montarEscena(canvas, alPerderContexto) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
  const escena = new T.Scene();
  const camara = new T.PerspectiveCamera(33, 1, .05, 100);
  const controles = new OrbitControls(camara, canvas);
  let observador;
  let entorno;
  function liberar() {
    observador?.disconnect();
    canvas.removeEventListener('webglcontextlost', perdido);
    canvas.removeEventListener('keydown', teclado);
    controles.removeEventListener('change', dibujar);
    controles.dispose();
    const recursos = new Set();
    escena.traverse((objeto) => {
      if (objeto.geometry) recursos.add(objeto.geometry);
      if (objeto.material) {
        recursos.add(objeto.material);
        if (objeto.material.map) recursos.add(objeto.material.map);
      }
    });
    recursos.forEach((recurso) => recurso.dispose());
    entorno?.dispose();
    renderer.dispose();
  }
  function perdido(evento) {
    evento.preventDefault();
    alPerderContexto();
  }
  function dibujar() {
    renderer.render(escena, camara);
  }
  function encuadrar() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height, false);
    camara.aspect = width / height;
    camara.updateProjectionMatrix();
    // En retrato, todo el diámetro del pedestal también debe entrar en cuadro.
    const distancia = Math.max(12.0, 8.0 / camara.aspect);
    const direccion = camara.position.clone().sub(controles.target).normalize();
    camara.position.copy(controles.target).addScaledVector(direccion, distancia);
    controles.maxDistance = distancia * 1.65;
    controles.update();
    dibujar();
  }
  function inicio() {
    controles.target.set(0, 2.42, 0);
    camara.position.set(.20, 4.42, 11.5);
    encuadrar();
  }
  function mover(accion) {
    switch (accion) {
      case 'izquierda': controles.rotateLeft(Math.PI / 12); break;
      case 'derecha': controles.rotateLeft(-Math.PI / 12); break;
      case 'arriba': controles.rotateUp(Math.PI / 24); break;
      case 'abajo': controles.rotateUp(-Math.PI / 24); break;
      case 'acercar': controles.dollyIn(.84); break;
      case 'alejar': controles.dollyOut(.84); break;
      case 'inicio': inicio(); break;
    }
  }
  function teclado(evento) {
    const acciones = { ArrowLeft: 'izquierda', ArrowRight: 'derecha', ArrowUp: 'arriba',
      ArrowDown: 'abajo', '+': 'acercar', '=': 'acercar', '-': 'alejar', Home: 'inicio' };
    if (!acciones[evento.key]) return;
    evento.preventDefault();
    mover(acciones[evento.key]);
  }
  try {
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    escena.background = new T.Color(0x152c38);
    escena.fog = new T.FogExp2(0x152c38, .026);
    const sala = new RoomEnvironment(), pmrem = new T.PMREMGenerator(renderer);
    try { entorno = pmrem.fromScene(sala, .035); }
    finally { sala.dispose(); pmrem.dispose(); }
    escena.environment = entorno.texture;
    escena.environmentIntensity = .94;
    const model = crearModelo(); escena.add(model);
    escena.add(new T.HemisphereLight(0xffe9ce, 0x576f79, 1.1));
    const principal = new T.DirectionalLight(0xffdfb2, 3.3);
    principal.position.set(-4,7,5); escena.add(principal);
    const contra = new T.DirectionalLight(0xd0edff, 2.5);
    contra.position.set(2,4,-4); escena.add(contra);
    const suelo = new T.Mesh(new T.PlaneGeometry(150,150),
      new T.MeshStandardMaterial({color:0x243640, roughness:1, metalness:0}));
    suelo.rotation.x = -Math.PI/2; suelo.position.y = -.025; escena.add(suelo);
    const sombra = document.createElement('canvas');
    sombra.width = sombra.height = 128;
    const ctx = sombra.getContext('2d'), grad = ctx.createRadialGradient(64,64,5,64,64,64);
    grad.addColorStop(0, 'rgba(2,6,9,0.85)'); grad.addColorStop(.62, 'rgba(2,6,9,0.66)');
    grad.addColorStop(1, 'rgba(2,6,9,0)');
    ctx.fillStyle = grad; ctx.fillRect(0,0,128,128);
    const contacto = new T.Mesh(new T.PlaneGeometry(6,5),
      new T.MeshBasicMaterial({map:new T.CanvasTexture(sombra), transparent:true, depthWrite:false}));
    contacto.rotation.x = -Math.PI/2; contacto.position.y = -.012; escena.add(contacto);
    controles.enablePan = false;
    controles.enableDamping = false;
    controles.minDistance = 3.5;
    controles.minPolarAngle = .30;
    controles.maxPolarAngle = Math.PI/2-.03;
    controles.addEventListener('change', dibujar);
    canvas.addEventListener('keydown', teclado);
    canvas.addEventListener('webglcontextlost', perdido);
    inicio();
    observador = new ResizeObserver(encuadrar);
    observador.observe(canvas);
    return { mover, liberar };
  } catch (error) {
    liberar();
    throw error;
  }
}
