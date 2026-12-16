/**
 * Carga de modelos GLB con respaldo (fallback) a placeholders.
 *
 * Flujo por cada entrada del manifiesto:
 *   fetch(url) ──ok y no es HTML──► GLTFLoader.parseAsync() ──► modelo real (+ animaciones)
 *        └──── 404 / error / HTML ─► createPlaceholder(spec)  ──► figura provisional
 *
 * Se usa fetch() antes del GLTFLoader porque algunos servidores (incluido el de
 * desarrollo de Vite) responden con index.html cuando un archivo no existe; así
 * detectamos ese caso sin romper la escena.
 *
 * Las entradas con `partOf` no se descargan: se enlazan a nodos de otro GLB (ver linkPart).
 *
 * Los clips de animación exportados desde Blender (Action / NLA) quedan en
 * `asset.actions[nombreDelClip]`, listos para reproducirse con playClip().
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { MODELS_BASE_URL, floorBaseY } from '../data/assetManifest.js';
import { createPlaceholder } from './placeholders.js';

const gltfLoader = new GLTFLoader();
// Draco es opcional (compresión de mallas al exportar desde Blender). Three.js incluye
// los decodificadores y Vite los empaqueta automáticamente: funciona sin internet.
gltfLoader.setDRACOLoader(new DRACOLoader());

/** Descarga y lee un .glb. null si no existe (404 o el servidor responde con HTML). */
export async function loadGLB(url) {
  const res = await fetch(url);
  const type = res.headers.get('content-type') ?? '';
  if (!res.ok || type.includes('text/html')) return null;
  const buffer = await res.arrayBuffer();
  const basePath = url.slice(0, url.lastIndexOf('/') + 1);
  return gltfLoader.parseAsync(buffer, basePath);
}

/** Aplica posición/rotación/escala del manifiesto. */
export function placeAsset(entry, object) {
  const [x, y, z] = entry.position ?? [0, 0, 0];
  const baseY = entry.floor ? floorBaseY(entry.floor) : 0;
  object.position.set(x, baseY + y, z);
  object.rotation.y = THREE.MathUtils.degToRad(entry.rotationY ?? 0);
}

/**
 * Envuelve la escena del GLB en un grupo y la desplaza para que el borde inferior del
 * nodo `entry.alignTo` (el suelo de la sala) quede en y = 0. Así placeAsset() la deja
 * justo sobre el piso que le toca, sin importar a qué altura se modeló en Blender.
 */
function alignToFloor(scene, entry) {
  const ref = scene.getObjectByName(entry.alignTo);
  if (!ref) {
    console.warn(`[assets] ${entry.id}: no existe el nodo "${entry.alignTo}", no se alinea`);
    return scene;
  }
  scene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(ref);
  if (box.isEmpty()) {
    console.warn(`[assets] ${entry.id}: el nodo "${entry.alignTo}" no tiene geometría, no se alinea`);
    return scene;
  }
  scene.position.y -= box.min.y;
  const wrapper = new THREE.Group();
  wrapper.add(scene);
  return wrapper;
}

async function loadOne(entry) {
  const url = MODELS_BASE_URL + entry.file;
  let gltf = null;
  try {
    gltf = await loadGLB(url);
  } catch (err) {
    console.warn(`[assets] Error leyendo ${entry.file}:`, err);
  }

  let object;
  let mixer = null;
  const actions = {};

  if (gltf) {
    object = gltf.scene;
    object.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    if (entry.alignTo) object = alignToFloor(gltf.scene, entry);
    if (gltf.animations.length) {
      mixer = new THREE.AnimationMixer(gltf.scene);
      for (const clip of gltf.animations) actions[clip.name] = mixer.clipAction(clip);
      if (entry.loopAll) {
        // Blender exporta una acción por objeto; se juntan en un clip para que todas
        // vuelvan a empezar a la vez (si no, cada una se desfasa según su duración).
        const tracks = gltf.animations.flatMap((c) => c.tracks);
        actions.ciclo = mixer.clipAction(new THREE.AnimationClip('ciclo', -1, tracks));
        actions.ciclo.play();
      }
    }
    console.info(`[assets] ${entry.id}: GLB cargado (${gltf.animations.length} clips)`);
  } else {
    console.info(`[assets] ${entry.id}: no se encontró ${entry.file}, usando placeholder`);
    return placeholderAsset(entry);
  }

  finishObject(entry, object);
  return { entry, object, mixer, actions, isPlaceholder: false, animations: gltf.animations };
}

function finishObject(entry, object) {
  if (entry.scale) object.scale.setScalar(entry.scale);
  object.name = entry.id;
  object.userData.assetId = entry.id;
  placeAsset(entry, object);
}

function placeholderAsset(entry) {
  const object = createPlaceholder(entry.placeholder);
  finishObject(entry, object);
  return { entry, object, mixer: null, actions: {}, isPlaceholder: true, animations: [] };
}

/**
 * Entrada con `partOf`: no tiene archivo propio, apunta a objetos que ya están dentro de
 * otro GLB (p. ej. el switch dentro de capa-2.glb). `object` queda como el primer nodo,
 * `parts` como todos; esos nodos siguen siendo hijos de su piso (no se vuelven a añadir a
 * la escena). Si el GLB anfitrión no cargó o falta un nodo, se usa su placeholder.
 */
function linkPart(entry, loaded) {
  const host = loaded.get(entry.partOf);
  if (!host || host.isPlaceholder) return placeholderAsset(entry);
  // GLTFLoader limpia los nombres de Blender (quita '.', ':', '/', '[', ']' y cambia espacios por '_').
  const parts = entry.nodes.map((n) =>
    host.object.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(n)),
  );
  const missing = entry.nodes.filter((_, i) => !parts[i]);
  if (missing.length) {
    console.warn(`[assets] ${entry.id}: ${entry.partOf} no tiene ${missing.join(', ')}, usando placeholder`);
    return placeholderAsset(entry);
  }
  return { entry, object: parts[0], parts, linked: true, mixer: null, actions: {}, isPlaceholder: false, animations: [] };
}

/**
 * Carga todos los modelos del manifiesto en paralelo.
 * @param {Array} manifest
 * @param {(loaded:number,total:number)=>void} onProgress
 * @returns {Promise<Map<string, object>>} id → asset
 */
export async function loadAll(manifest, onProgress = () => {}) {
  let done = 0;
  onProgress(0, manifest.length);
  const files = await Promise.all(
    manifest.filter((e) => !e.partOf).map(async (entry) => {
      const asset = await loadOne(entry);
      onProgress(++done, manifest.length);
      return asset;
    }),
  );
  const loaded = new Map(files.map((a) => [a.entry.id, a]));
  for (const entry of manifest.filter((e) => e.partOf)) {
    loaded.set(entry.id, linkPart(entry, loaded));
    onProgress(++done, manifest.length);
  }
  // Mismo orden que el manifiesto (la galería lo usa).
  return new Map(manifest.map((e) => [e.id, loaded.get(e.id)]));
}

/**
 * Reproduce un clip de animación de un asset (si existe).
 * @returns {boolean} true si el clip existía.
 */
export function playClip(asset, clipName, { loop = false } = {}) {
  const action = asset?.actions?.[clipName];
  if (!action) return false;
  action.reset();
  action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
  action.clampWhenFinished = !loop;
  action.play();
  return true;
}
