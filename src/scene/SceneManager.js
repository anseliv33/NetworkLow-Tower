/**
 * Núcleo de la escena 3D.
 *
 * Crea:
 *  - WebGLRenderer: dibuja la escena en el <canvas> usando la GPU.
 *  - CSS2DRenderer: dibuja etiquetas HTML (nombres de los pisos) alineadas con objetos 3D.
 *  - Scene + PerspectiveCamera.
 *  - El bucle de render (requestAnimationFrame ≈ 60 veces por segundo) que en cada
 *    cuadro actualiza animaciones (AnimationMixer), controles y vuelve a dibujar.
 *
 * Otros módulos se enganchan al bucle con onUpdate((dt, elapsed) => { ... }).
 */
import * as THREE from 'three';
import { CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js';

export class SceneManager {
  constructor(container) {
    this.container = container;
    this.timer = new THREE.Timer(); // mide el tiempo entre cuadros
    this.updaters = new Set();
    this.mixers = new Set();
    /** Si es true no se dibuja nada (p. ej. mientras la pantalla de carga tapa la escena). */
    this.paused = false;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.className = 'scene-canvas';
    container.appendChild(this.renderer.domElement);

    this.labelRenderer = new CSS2DRenderer();
    this.labelRenderer.domElement.className = 'scene-labels';
    container.appendChild(this.labelRenderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0b1220');
    this.scene.fog = new THREE.Fog('#0b1220', 45, 110);

    this.camera = new THREE.PerspectiveCamera(45, 1, 0.1, 300);
    this.camera.position.set(22, 16, 26);

    this.resize = this.resize.bind(this);
    window.addEventListener('resize', this.resize);
    this.resize();
  }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.container;
    this.size = { w, h };
    this.camera.aspect = w / h;
    // En pantallas verticales (móvil) se abre el campo de visión para que quepa la torre.
    this.camera.fov = w / h < 0.8 ? 60 : 45;
    this.renderer.setSize(w, h);
    this.labelRenderer.setSize(w, h);
    this.#applyOffset();
  }

  /**
   * Márgenes (px) que tapan la escena: riel, panel, barra superior.
   * Se desplaza el centro de proyección al centro del área libre con
   * camera.setViewOffset(), así la torre no queda escondida detrás del panel.
   */
  setInsets({ top = 0, right = 0, bottom = 0, left = 0 }) {
    this.insets = { top, right, bottom, left };
    this.#applyOffset();
  }

  #applyOffset() {
    const { w, h } = this.size;
    const i = this.insets ?? { top: 0, right: 0, bottom: 0, left: 0 };
    const dx = (i.right - i.left) / 2;
    const dy = (i.bottom - i.top) / 2;
    this.camera.setViewOffset(w, h, dx, dy, w, h);
    this.camera.updateProjectionMatrix();
  }

  /** Tamaño (px) del área de la escena que no está tapada por la interfaz. */
  getVisibleSize() {
    const i = this.insets ?? { top: 0, right: 0, bottom: 0, left: 0 };
    return {
      w: Math.max(this.size.w - i.left - i.right, 120),
      h: Math.max(this.size.h - i.top - i.bottom, 120),
      fullH: this.size.h,
    };
  }

  /** Registra una función que se ejecuta en cada cuadro. Devuelve función para quitarla. */
  onUpdate(fn) {
    this.updaters.add(fn);
    return () => this.updaters.delete(fn);
  }

  addMixer(mixer) {
    if (mixer) this.mixers.add(mixer);
  }

  start() {
    this.renderer.setAnimationLoop((timestamp) => {
      this.timer.update(timestamp);
      if (this.paused) return;
      const dt = Math.min(this.timer.getDelta(), 0.1);
      const elapsed = this.timer.getElapsed();
      for (const m of this.mixers) m.update(dt);
      for (const fn of this.updaters) fn(dt, elapsed);
      this.renderer.render(this.scene, this.camera);
      this.labelRenderer.render(this.scene, this.camera);
    });
  }
}
