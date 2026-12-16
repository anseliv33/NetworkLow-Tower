/**
 * Punto de entrada de NetworkLow Tower.
 *
 * Orden de arranque:
 *  1. Crear la escena 3D (renderer, cámara, luces) y empezar a dibujar.
 *  2. Cargar todos los modelos del manifiesto (GLB reales o placeholders).
 *  3. Montar la torre interactiva, la cápsula y la navegación.
 *  4. Esperar el clic en "Comenzar" y arrancar el enrutador (#/...).
 */
import './styles/variables.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/panels.css';

import * as THREE from 'three';
import { bus } from './core/eventBus.js';
import { navigate, startRouter } from './core/router.js';
import { MODELS } from './data/assetManifest.js';
import { initScenarios } from './interaction/scenarios.js';
import { loadAll } from './scene/assetLoader.js';
import { CameraRig } from './scene/camera.js';
import { Capsule } from './scene/capsule.js';
import { setupEnvironment } from './scene/lights.js';
import { SceneManager } from './scene/SceneManager.js';
import { TowerInteraction } from './scene/tower.js';
import { renderCredits } from './ui/credits.js';
import { loadFailCinematic } from './ui/failCinematic.js';
import { renderGallery } from './ui/gallery.js';
import { renderHome } from './ui/home.js';
import { renderLayer } from './ui/layerPanel.js';
import { setProgress, showError, waitForStart } from './ui/loadingScreen.js';
import { initNav } from './ui/nav.js';
import { renderTransmission, stopTransmission } from './ui/transmission.js';

async function boot() {
  const sm = new SceneManager(document.getElementById('scene'));
  setupEnvironment(sm.scene);
  const cameraRig = new CameraRig(sm.camera, sm.renderer.domElement, sm);
  trackInsets(sm);
  // La pantalla de carga tapa la escena: dibujarla detrás solo le quita fluidez a la página.
  sm.paused = true;
  sm.start();

  const assets = await loadAll(MODELS, setProgress);
  for (const asset of assets.values()) {
    if (asset.linked) continue; // ya está en la escena, dentro de su piso
    sm.scene.add(asset.object);
    sm.addMixer(asset.mixer);
  }
  applyFloorModels(assets);
  // Compila los shaders ahora (con la barra de carga visible) y no en el primer cuadro tras "Comenzar".
  await sm.renderer.compileAsync(sm.scene, sm.camera);

  const tower = new TowerInteraction(sm, { onFloorClick: (n) => navigate(`#/capa/${n}`) });
  const capsule = new Capsule(sm, assets.get('capsula'), 7);
  const ctx = { sm, assets, cameraRig, tower, capsule };
  // Útil para depurar desde la consola del navegador (y para scripts/smoke-test-models.mjs).
  window.networkLow = {
    ...ctx,
    boxOf: (object, precise = false) => new THREE.Box3().setFromObject(object, precise),
  };

  initNav();
  initScenarios(ctx);
  initAudioToggle();

  bus.on('route:change', (route) => {
    if (route.previous?.name === 'transmision') stopTransmission();
    tower.setSelected(route.name === 'layer' ? route.layer : null);
    tower.setLabelsVisible(route.name !== 'galeria');
    document.body.dataset.route = route.name;

    switch (route.name) {
      case 'home':
        renderHome();
        cameraRig.viewHome();
        break;
      case 'layer':
        renderLayer(route.layer);
        cameraRig.viewFloor(route.layer, floorWidth(assets.get(`capa-${route.layer}`)));
        capsule.moveTo(route.layer);
        loadFailCinematic(route.layer); // se descarga de antemano: "Simular fallo" abre al instante
        break;
      case 'transmision':
        renderTransmission(ctx);
        cameraRig.viewTransmission();
        break;
      case 'galeria':
        renderGallery(ctx);
        cameraRig.viewHome();
        break;
      case 'creditos':
        renderCredits(ctx);
        cameraRig.viewHome();
        break;
    }
  });

  const shown = [...assets.values()].filter((a) => !a.superseded);
  const placeholders = shown.filter((a) => a.isPlaceholder).length;
  await waitForStart(
    placeholders
      ? `Listo · ${shown.length - placeholders} modelos finales, ${placeholders} ${placeholders === 1 ? 'provisional' : 'provisionales'}`
      : `Listo · ${shown.length} modelos cargados`,
  );
  sm.paused = false; // la escena aparece mientras la pantalla de carga se desvanece
  startRouter();
}

/**
 * Ancho (m) a encuadrar para un piso: la diagonal de su modelo, porque la cámara lo mira
 * en diagonal. Se mide una sola vez (al cargar, antes de que las animaciones muevan nada).
 * undefined si no hay GLB.
 */
function floorWidth(asset) {
  if (!asset || asset.isPlaceholder) return undefined;
  if (asset.viewWidth === undefined) {
    const size = new THREE.Box3().setFromObject(asset.object).getSize(new THREE.Vector3());
    asset.viewWidth = Math.hypot(size.x, size.z);
  }
  return asset.viewWidth;
}

/**
 * Cuando un piso completo (capa-N.glb) carga:
 *  - se oculta la sala equivalente de torre.glb (si no, habría dos juegos de paredes), y
 *  - se ocultan los dispositivos provisionales de ese piso (el .glb ya trae los reales).
 * La cápsula no se toca: recorre todos los pisos.
 */
function applyFloorModels(assets) {
  const tower = assets.get('torre');
  // Un placeholder vacío (tipo 'none') no tiene nada que mostrar ni que listar.
  for (const a of assets.values()) {
    if (a.isPlaceholder && a.entry.placeholder?.type === 'none') {
      a.superseded = true;
      a.object.visible = false;
    }
  }
  for (const floorAsset of assets.values()) {
    const { entry } = floorAsset;
    if (!entry.towerNode) continue;
    if (floorAsset.isPlaceholder) continue; // piso sin GLB: ya marcado arriba
    floorWidth(floorAsset);
    const shell = tower?.isPlaceholder ? null : tower?.object.getObjectByName(entry.towerNode);
    if (shell) shell.visible = false;
    for (const other of assets.values()) {
      if (other === floorAsset || other.entry.id === 'capsula') continue;
      if (other.entry.floor === entry.floor && other.isPlaceholder) {
        other.object.visible = false;
        other.superseded = true;
      }
    }
  }
}

/**
 * Mide qué parte de la pantalla tapan la barra, el riel y el panel, y se lo informa
 * a la escena para que la torre se centre en el espacio libre.
 * ResizeObserver avisa cuando el panel cambia de tamaño (p. ej. galería = panel ancho).
 */
function trackInsets(sm) {
  const topbar = document.querySelector('.topbar');
  const rail = document.getElementById('floor-rail');
  const panel = document.getElementById('panel');

  const measure = () => {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const r = rail.getBoundingClientRect();
    const p = panel.getBoundingClientRect();
    const railHorizontal = r.width > r.height;
    const panelAtBottom = p.width > W * 0.8;
    const collapsed = panel.classList.contains('is-collapsed');
    sm.setInsets({
      top: railHorizontal ? r.bottom : topbar.getBoundingClientRect().bottom,
      left: railHorizontal ? 0 : r.right,
      right: collapsed || panelAtBottom ? 0 : W - p.left,
      bottom: !collapsed && panelAtBottom ? H - p.top : 0,
    });
  };

  new ResizeObserver(measure).observe(panel);
  panel.addEventListener('transitionend', measure);
  window.addEventListener('resize', measure);
  measure();
}

/** Botón de sonido: solo emite el estado; el módulo de audio decide qué hacer. */
function initAudioToggle() {
  const btn = document.getElementById('audio-toggle');
  btn.addEventListener('click', () => {
    const muted = btn.getAttribute('aria-pressed') !== 'true';
    btn.setAttribute('aria-pressed', String(muted));
    bus.emit('audio:toggle', { muted });
  });
}

boot().catch((err) => {
  console.error(err);
  showError('No se pudo iniciar la escena 3D. Verifica que tu navegador soporte WebGL.');
});
