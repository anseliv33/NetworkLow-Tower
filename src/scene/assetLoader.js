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

async function tryLoadGLB(url) {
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

async function loadOne(entry) {
  const url = MODELS_BASE_URL + entry.file;
  let gltf = null;
  try {
    gltf = await tryLoadGLB(url);
  } catch (err) {
    console.warn(`[assets] Error leyendo ${entry.file}:`, err);
  }

  let object;
  let mixer = null;
  const actions = {};

  if (gltf) {
    object = gltf.scene;
    if (entry.scale) object.scale.setScalar(entry.scale);
    object.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    if (gltf.animations.length) {
      mixer = new THREE.AnimationMixer(object);
      for (const clip of gltf.animations) actions[clip.name] = mixer.clipAction(clip);
    }
    console.info(`[assets] ${entry.id}: GLB cargado (${gltf.animations.length} clips)`);
  } else {
    object = createPlaceholder(entry.placeholder);
    console.info(`[assets] ${entry.id}: no se encontró ${entry.file}, usando placeholder`);
  }

  object.name = entry.id;
  object.userData.assetId = entry.id;
  placeAsset(entry, object);

  return { entry, object, mixer, actions, isPlaceholder: !gltf, animations: gltf?.animations ?? [] };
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
  const results = await Promise.all(
    manifest.map(async (entry) => {
      const asset = await loadOne(entry);
      onProgress(++done, manifest.length);
      return asset;
    }),
  );
  return new Map(results.map((a) => [a.entry.id, a]));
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
