/**
 * Cinemáticas de fallo (una por capa).
 *
 * Al pulsar "Simular fallo", scenarios.js llama a playFailCinematic(capa): se abre un
 * reproductor a pantalla completa con la animación de fallo de esa capa, vista desde la
 * cámara que se animó en Blender.
 *
 * Archivos: public/assets/models/fallos/capa-N-fallo.glb, exportados de
 * blender/fallos/Capa_N_Fallo.blend con blender/export_fallos.py (npm run export:fallos).
 * Si falta el .glb de una capa, playFailCinematic() devuelve false y el escenario sigue
 * como antes (destello rojo en la torre).
 *
 * Estas escenas son "decorados" de 8–14 m, más grandes que un piso de la torre, por eso no se
 * colocan dentro de la torre: se dibujan en un lienzo propio, en 16:9 como el render de Blender.
 *
 * Lo que glTF no anima y el exportador guardó como datos extra (`userData`):
 *   cámara  fallo_cam = { fps, start, end, aspect, ortho, bg, p11: [por cuadro], shift: [por cuadro] | null }
 *   objeto  fallo_vis = [[cuadro, 0|1], ...]   (visibilidad animada, hide_render)
 *
 * Eventos (para audio): `cinematic:start` y `cinematic:end` con { layer }.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { bus } from '../core/eventBus.js';
import { MODELS_BASE_URL } from '../data/assetManifest.js';
import { loadGLB } from '../scene/assetLoader.js';
import { esc } from './panel.js';

export const failCinematicFile = (layer) => `fallos/capa-${layer}-fallo.glb`;

const LIGHTING = { key: 1.2, environment: 0.45 };

const cache = new Map(); // capa → Promise<cinemática | null>

/** Descarga y prepara la cinemática de una capa (una sola vez). null si no existe. */
export function loadFailCinematic(layer) {
  if (!cache.has(layer)) {
    const p = loadGLB(MODELS_BASE_URL + failCinematicFile(layer))
      .then((gltf) => (gltf ? prepare(gltf) : null))
      .catch((err) => {
        console.warn(`[fallo] No se pudo cargar la cinemática de la capa ${layer}:`, err);
        return null;
      });
    cache.set(layer, p);
    p.then((c) => c || cache.delete(layer)); // si falló, se reintenta la próxima vez
  }
  return cache.get(layer);
}

function prepare(gltf) {
  const root = gltf.scene;
  let camera = null;
  const toggles = [];
  root.traverse((o) => {
    if (o.userData.fallo_cam && o.isCamera) camera = o;
    if (o.userData.fallo_vis) toggles.push({ object: o, changes: parseJSON(o.userData.fallo_vis) });
  });
  camera ??= gltf.cameras[0];
  if (!camera) throw new Error('el GLB no tiene cámara');
  const meta = parseJSON(camera.userData.fallo_cam ?? '{}');
  meta.fps ??= 24;
  meta.start ??= 1;
  meta.end ??= Math.round(Math.max(...gltf.animations.map((c) => c.duration)) * meta.fps);
  meta.aspect ??= 16 / 9;

  // Blender exporta una acción por objeto: se juntan en un solo clip que se mueve a mano.
  const mixer = new THREE.AnimationMixer(root);
  const tracks = gltf.animations.flatMap((c) => c.tracks);
  const clip = new THREE.AnimationClip('fallo', -1, tracks);
  mixer.clipAction(clip).play();

  const scene = new THREE.Scene();
  const bg = new THREE.Color().setRGB(...(meta.bg ?? [0.02, 0.03, 0.06]), THREE.LinearSRGBColorSpace);
  scene.background = bg;
  scene.add(root);
  // Las luces de área de Blender no existen en glTF: se reemplazan por una luz principal
  // frontal y un entorno de estudio tenue (LIGHTING), ajustados a ojo contra el render de EEVEE.
  const key = new THREE.DirectionalLight('#dbe8ff', LIGHTING.key);
  key.position.set(-2, 6, 10);
  scene.add(key);
  scene.environmentIntensity = LIGHTING.environment;

  return { scene, root, camera, meta, mixer, toggles, clipDuration: clip.duration };
}

const parseJSON = (s) => (typeof s === 'string' ? JSON.parse(s) : s);

/** Pone la cinemática en el cuadro (fraccionario) `frame` de Blender. */
function seek(c, frame) {
  const { meta, camera } = c;
  // glTF guarda el tiempo como cuadro / fps. Justo por debajo del final: en t = duración
  // exacta la acción (en bucle) volvería al cuadro 0.
  c.mixer.setTime(Math.min(Math.max(frame / meta.fps, 0), c.clipDuration - 1e-4));
  // Índice fraccionario en los datos muestreados por cuadro (interpolación lineal).
  const sample = (list) => {
    const i = Math.min(Math.max(frame - meta.start, 0), list.length - 1);
    const k = Math.floor(i);
    const a = list[k];
    const b = list[Math.min(k + 1, list.length - 1)];
    const t = i - k;
    return Array.isArray(a) ? a.map((v, j) => v + (b[j] - v) * t) : a + (b - a) * t;
  };
  const p11 = meta.p11;
  if (p11?.length) {
    const v = sample(p11);
    if (camera.isPerspectiveCamera) {
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(1 / v));
      camera.aspect = meta.aspect;
    } else {
      const h = 1 / v;
      camera.top = h;
      camera.bottom = -h;
      camera.left = -h * meta.aspect;
      camera.right = h * meta.aspect;
    }
  } else if (camera.isPerspectiveCamera) {
    camera.aspect = meta.aspect;
  }
  camera.updateProjectionMatrix();
  if (meta.shift?.length) {
    const shift = sample(meta.shift);
    // Shift X/Y de la lente de Blender: se copia tal cual a la matriz (three la guarda por columnas).
    const e = camera.projectionMatrix.elements;
    [e[8], e[9], e[12], e[13]] = camera.isPerspectiveCamera
      ? [shift[0], shift[1], e[12], e[13]]
      : [e[8], e[9], shift[2], shift[3]];
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
  const f = Math.floor(frame + 1e-4);
  for (const { object, changes } of c.toggles) {
    let visible = true;
    for (const [at, vis] of changes) {
      if (at > f) break;
      visible = !!vis;
    }
    object.visible = visible;
  }
}

// ─── Reproductor ────────────────────────────────────────────────────────────

let ui = null;

function buildUI() {
  const el = document.createElement('div');
  el.className = 'cinematic';
  el.hidden = true;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', 'cinematic-title');
  el.innerHTML = `
    <div class="cinematic__frame">
      <header class="cinematic__header">
        <div>
          <p class="eyebrow cinematic__eyebrow"></p>
          <h2 class="cinematic__title" id="cinematic-title"></h2>
        </div>
        <button class="icon-btn cinematic__close" type="button" data-act="close" title="Cerrar (Esc)">
          <span aria-hidden="true">✕</span><span class="sr-only">Cerrar animación</span>
        </button>
      </header>
      <div class="cinematic__stage">
        <p class="cinematic__status" role="status"></p>
      </div>
      <footer class="cinematic__controls">
        <button class="btn btn--small" type="button" data-act="toggle" aria-label="Pausar">⏸</button>
        <div class="cinematic__track" role="slider" tabindex="0" aria-label="Progreso de la animación"
             aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
          <div class="cinematic__bar"></div>
        </div>
        <span class="cinematic__time" aria-hidden="true">0,0 s</span>
        <button class="btn btn--small" type="button" data-act="replay">↺ Repetir</button>
      </footer>
    </div>`;
  document.getElementById('app').append(el);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  // Blender usa AgX, pero el AgX de three.js lava los colores brillantes (los textos emisivos
  // quedaban blancos); Neutral conserva los tonos y, con esta exposición, se parece más al render.
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.8;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.className = 'cinematic__canvas';
  const stage = el.querySelector('.cinematic__stage');
  stage.prepend(renderer.domElement);
  const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;

  const q = (s) => el.querySelector(s);
  return {
    el,
    stage,
    renderer,
    env,
    eyebrow: q('.cinematic__eyebrow'),
    title: q('.cinematic__title'),
    status: q('.cinematic__status'),
    toggle: q('[data-act="toggle"]'),
    replay: q('[data-act="replay"]'),
    close: q('[data-act="close"]'),
    track: q('.cinematic__track'),
    bar: q('.cinematic__bar'),
    time: q('.cinematic__time'),
  };
}

/** Ajusta el lienzo al mayor rectángulo 16:9 que cabe en el escenario. */
function fit(aspect) {
  const { clientWidth: w, clientHeight: h } = ui.stage;
  const cw = Math.max(1, Math.min(w, h * aspect));
  const ch = Math.max(1, cw / aspect);
  ui.renderer.setSize(Math.round(cw), Math.round(ch));
}

let current = null; // reproducción en curso

/**
 * Abre el reproductor y reproduce la cinemática de fallo de `layer`.
 * @param {number} layer
 * @param {{ title?: string, accent?: string, sm?: import('../scene/SceneManager.js').SceneManager }} opts
 * @returns {Promise<boolean>} se resuelve al cerrar (true) o enseguida si la capa no tiene cinemática (false).
 */
export async function playFailCinematic(layer, { title = '', accent = '#ef4444', sm } = {}) {
  ui ??= buildUI();
  current?.finish();

  const opener = document.activeElement;
  ui.el.style.setProperty('--accent', accent);
  ui.eyebrow.textContent = `Capa ${layer} · Escenario fallido`;
  ui.title.innerHTML = esc(title || 'Simulación de fallo');
  ui.status.textContent = 'Cargando animación…';
  ui.status.hidden = false;
  ui.renderer.domElement.style.visibility = 'hidden';
  ui.el.hidden = false;
  ui.close.focus();

  const session = { closed: false, started: false };
  let resolveDone;
  const done = new Promise((r) => (resolveDone = r));
  const finish = (shown) => {
    if (session.closed) return;
    session.closed = true;
    ui.renderer.setAnimationLoop(null);
    ui.track.onpointermove = ui.track.onpointerup = ui.track.onpointercancel = null;
    ui.el.hidden = true;
    for (const off of offs) off();
    if (sm) sm.paused = false;
    if (current === session) current = null;
    if (shown) bus.emit('cinematic:end', { layer });
    if (opener?.isConnected) opener.focus({ preventScroll: true });
    resolveDone(shown);
  };
  session.finish = () => finish(session.started);
  current = session;

  const offs = [
    listen(ui.close, 'click', () => session.finish()),
    listen(window, 'keydown', (e) => e.key === 'Escape' && session.finish()),
    listen(ui.el, 'keydown', (e) => trapFocus(e, ui.el)),
    bus.on('route:change', () => session.finish()),
  ];

  const c = await loadFailCinematic(layer);
  if (session.closed) return done;
  if (!c) {
    finish(false);
    return done;
  }

  c.scene.environment = ui.env;
  fit(c.meta.aspect);
  try {
    await ui.renderer.compileAsync(c.scene, c.camera);
  } catch (err) {
    console.warn(`[fallo] No se pudo preparar la cinemática de la capa ${layer}:`, err);
    finish(false);
    return done;
  }
  if (session.closed) return done;

  // La torre queda tapada: no hace falta dibujarla mientras tanto.
  if (sm) sm.paused = true;
  session.started = true;
  ui.status.hidden = true;
  ui.renderer.domElement.style.visibility = '';
  bus.emit('cinematic:start', { layer });

  const { meta } = c;
  let frame = meta.start;
  let playing = true;
  let last = null; // marca de tiempo del cuadro anterior (la primera la da el propio bucle)
  let drawnFrame = null;
  let drawnWidth = 0;
  const setPlaying = (p) => {
    playing = p;
    ui.toggle.textContent = p ? '⏸' : '▶';
    ui.toggle.setAttribute('aria-label', p ? 'Pausar' : 'Reproducir');
  };
  setPlaying(true);
  const seekTo = (fraction) => {
    frame = meta.start + Math.min(Math.max(fraction, 0), 1) * (meta.end - meta.start);
  };

  offs.push(
    listen(ui.toggle, 'click', () => {
      if (!playing && frame >= meta.end) frame = meta.start;
      setPlaying(!playing);
    }),
    listen(ui.replay, 'click', () => {
      frame = meta.start;
      setPlaying(true);
    }),
    listen(ui.track, 'pointerdown', (e) => {
      const scrub = (ev) => {
        const r = ui.track.getBoundingClientRect();
        if (r.width > 0) seekTo((ev.clientX - r.left) / r.width);
      };
      scrub(e);
      ui.track.setPointerCapture(e.pointerId);
      ui.track.onpointermove = scrub;
      ui.track.onpointerup = ui.track.onpointercancel = () => (ui.track.onpointermove = null);
    }),
    listen(ui.track, 'keydown', (e) => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (step) frame = Math.min(Math.max(frame + step * meta.fps, meta.start), meta.end);
    }),
    listen(window, 'resize', () => fit(meta.aspect)),
  );

  ui.renderer.setAnimationLoop((now) => {
    // Tope de 0,25 s: en equipos lentos salta cuadros en vez de ir en cámara lenta, y al volver
    // de otra pestaña no se come de golpe el tiempo que estuvo oculta.
    const dt = last === null ? 0 : Math.min(Math.max((now - last) / 1000, 0), 0.25);
    last = now;
    if (playing) {
      frame += dt * meta.fps;
      if (frame >= meta.end) {
        frame = meta.end; // se queda en el último cuadro (el resumen) hasta que el usuario cierre
        setPlaying(false);
      }
    }
    // En pausa (p. ej. en el resumen final) no se redibuja si nada cambió: ahorra GPU y batería.
    if (frame === drawnFrame && ui.renderer.domElement.width === drawnWidth) return;
    drawnFrame = frame;
    drawnWidth = ui.renderer.domElement.width;
    seek(c, frame);
    ui.renderer.render(c.scene, c.camera);
    const pct = ((frame - meta.start) / (meta.end - meta.start)) * 100;
    ui.bar.style.width = `${pct}%`;
    ui.track.setAttribute('aria-valuenow', String(Math.round(pct)));
    ui.time.textContent = `${((frame - meta.start) / meta.fps).toFixed(1).replace('.', ',')} s`;
  });

  // Para depurar y para scripts/smoke-test-fallos.mjs.
  if (window.networkLow) {
    window.networkLow.cinematic = {
      layer,
      c,
      renderer: ui.renderer,
      get frame() { return frame; },
      get playing() { return playing; },
      /** Pausa en un cuadro de Blender (para comparar con el render). */
      pauseAt(f) { frame = f; setPlaying(false); },
    };
  }

  return done;
}

/** Tab / Mayús+Tab dan la vuelta dentro del diálogo (no se escapa a la página de atrás). */
function trapFocus(e, root) {
  if (e.key !== 'Tab') return;
  const items = [...root.querySelectorAll('button, [tabindex="0"]')].filter((el) => !el.disabled && el.offsetParent);
  if (!items.length) return;
  const first = items[0];
  const lastItem = items[items.length - 1];
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    lastItem.focus();
  } else if (!e.shiftKey && document.activeElement === lastItem) {
    e.preventDefault();
    first.focus();
  }
}

function listen(target, type, fn) {
  target.addEventListener(type, fn);
  return () => target.removeEventListener(type, fn);
}
