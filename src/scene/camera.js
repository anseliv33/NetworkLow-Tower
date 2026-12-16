/**
 * Control de cámara.
 *
 * OrbitControls permite al usuario girar (arrastrar), acercar (rueda / pellizco)
 * y desplazar (clic derecho) la cámara alrededor de un punto objetivo (target).
 *
 * flyTo() mueve suavemente la cámara y su objetivo a una nueva vista
 * interpolando ambas posiciones en el tiempo (ver core/tween.js).
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { tween } from '../core/tween.js';
import { FLOOR_COUNT, FLOOR_HEIGHT, floorCenterY } from '../data/assetManifest.js';

const TOWER_TOP = FLOOR_COUNT * FLOOR_HEIGHT;

export class CameraRig {
  constructor(camera, domElement, sceneManager) {
    this.camera = camera;
    this.sm = sceneManager;
    this.controls = new OrbitControls(camera, domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 4;
    this.controls.maxDistance = 70;
    this.controls.maxPolarAngle = Math.PI * 0.495; // no bajar del suelo
    this.controls.target.set(0, TOWER_TOP / 2, 0);
    this.flight = null;

    sceneManager.onUpdate(() => this.controls.update());
  }

  /** Vuela a `position` mirando a `target` (Vector3 o [x,y,z]). */
  async flyTo(position, target, duration = 1.4) {
    this.flight?.abort();
    const controller = new AbortController();
    this.flight = controller;

    const fromPos = this.camera.position.clone();
    const fromTarget = this.controls.target.clone();
    const toPos = new THREE.Vector3(...toArray(position));
    const toTarget = new THREE.Vector3(...toArray(target));

    this.controls.enabled = false;
    await tween({
      duration,
      signal: controller.signal,
      onUpdate: (t) => {
        this.camera.position.lerpVectors(fromPos, toPos, t);
        this.controls.target.lerpVectors(fromTarget, toTarget, t);
      },
    });
    if (this.flight === controller) {
      this.controls.enabled = true;
      this.flight = null;
    }
  }

  /**
   * Distancia necesaria para que un volumen de `height` x `width` metros quepa en
   * el área visible (sin contar riel ni panel). Usa trigonometría del campo de visión:
   * a distancia d, la cámara ve una altura de 2·d·tan(fov/2).
   */
  fitDistance(height, width, margin = 1.12) {
    const { w, h, fullH } = this.sm.getVisibleSize();
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2);
    const dV = height / 2 / (tanHalf * (h / fullH));
    const dH = width / 2 / (tanHalf * (w / fullH));
    return Math.max(dV, dH) * margin;
  }

  /** Coloca la cámara a `distance` del objetivo, en la dirección `dir`. */
  #orbitView(target, distance, dir = [0.62, 0.38, 0.7], duration) {
    const d = new THREE.Vector3(...dir).normalize().multiplyScalar(distance);
    const t = new THREE.Vector3(...target);
    return this.flyTo(t.clone().add(d), t, duration);
  }

  /** Vista exterior de toda la torre (inicio). */
  viewHome() {
    // Torre + techo ≈ 27 m de alto, ≈ 13 m de ancho con las etiquetas.
    return this.#orbitView([0, TOWER_TOP / 2 + 2, 0], this.fitDistance(29, 16));
  }

  /**
   * Vista enfocada en un piso, desde el lado donde están los dispositivos (+x, +z).
   * `width`: ancho a encuadrar en metros (cada sala de Torre_OSI.blend mide ≈ 4,5 m;
   * main.js pasa el ancho real del modelo del piso si lo hay).
   */
  viewFloor(floor, width = 6.5) {
    const y = floorCenterY(floor);
    // Dirección casi horizontal: la cámara queda bajo la losa del piso superior.
    return this.#orbitView([0, y - 0.3, 0], Math.max(this.fitDistance(4, width), 7), [0.75, 0.12, 0.66]);
  }

  /** Vista de la transmisión: toda la columna central. */
  viewTransmission() {
    return this.#orbitView([0, TOWER_TOP / 2, 0], this.fitDistance(24, 13), [0.62, 0.3, 0.72]);
  }

  /**
   * Encuadra uno o varios objetos que están dentro de un piso (galería): misma dirección
   * casi horizontal que viewFloor(), así la cámara entra por el lado abierto de la sala
   * y no queda por encima de la losa del piso superior.
   */
  viewPart(objects) {
    const box = new THREE.Box3();
    for (const o of objects) box.expandByObject(o);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const dist = Math.max(this.fitDistance(size.y + 0.6, Math.hypot(size.x, size.z) + 0.6), 4);
    return this.#orbitView(center.toArray(), dist, [0.75, 0.12, 0.66]);
  }

  /** Encuadra un objeto cualquiera (galería). */
  viewObject(object) {
    const box = new THREE.Box3().setFromObject(object);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3()).length();
    const dist = Math.max(size * 1.8, 4);
    const dir = new THREE.Vector3(center.x, 0, center.z);
    if (dir.lengthSq() < 0.01) dir.set(1, 0, 1);
    dir.normalize();
    const pos = center.clone().addScaledVector(dir, dist).add(new THREE.Vector3(0, dist * 0.4, 0));
    return this.flyTo(pos, center);
  }
}

const toArray = (v) => (Array.isArray(v) ? v : [v.x, v.y, v.z]);
