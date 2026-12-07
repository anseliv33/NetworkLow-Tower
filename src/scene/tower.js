/**
 * Capa interactiva de la torre (independiente de si el modelo es real o placeholder).
 *
 * Por cada piso crea:
 *  - Un volumen invisible para detectar clics/hover con Raycaster.
 *  - Un anillo de color (indicador de estado) que se ilumina al seleccionar
 *    y destella verde/rojo en los escenarios de éxito/fallo.
 *  - Una etiqueta HTML (CSS2DObject) con número y nombre de la capa.
 *
 * Raycasting: se lanza un "rayo" desde la cámara a través del puntero del ratón
 * y se calcula qué objeto 3D toca primero.
 */
import * as THREE from 'three';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { LAYERS } from '../data/layers.js';
import { FLOOR_HEIGHT, TOWER_RADIUS, floorBaseY, floorCenterY } from '../data/assetManifest.js';
import { tween } from '../core/tween.js';

export class TowerInteraction {
  constructor(sceneManager, { onFloorClick } = {}) {
    this.sm = sceneManager;
    this.group = new THREE.Group();
    this.group.name = 'torre-interaccion';
    this.floors = new Map();
    this.hovered = null;
    this.selected = null;
    this.onFloorClick = onFloorClick;

    const hitGeo = new THREE.CylinderGeometry(TOWER_RADIUS + 0.3, TOWER_RADIUS + 0.3, FLOOR_HEIGHT, 24);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const ringGeo = new THREE.TorusGeometry(TOWER_RADIUS + 0.45, 0.07, 8, 96);

    for (const layer of LAYERS) {
      const n = layer.number;

      const hit = new THREE.Mesh(hitGeo, hitMat);
      hit.position.y = floorCenterY(n);
      hit.userData.floor = n;

      const ringMat = new THREE.MeshBasicMaterial({ color: layer.color, transparent: true, opacity: 0.35 });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = floorBaseY(n) + 0.12;

      const el = document.createElement('button');
      el.className = 'floor-label';
      el.style.setProperty('--layer-color', layer.color);
      el.innerHTML = `<span class="floor-label__num">${n}</span><span class="floor-label__name">${layer.name}</span>`;
      el.addEventListener('click', () => this.onFloorClick?.(n));
      const label = new CSS2DObject(el);
      // Etiquetas en el lado izquierdo de la torre (desde la vista inicial).
      label.position.set(-TOWER_RADIUS - 0.6, floorCenterY(n), TOWER_RADIUS * 0.55);

      this.group.add(hit, ring, label);
      this.floors.set(n, { layer, hit, ring, ringMat, label, el });
    }
    this.sm.scene.add(this.group);
    this.#bindPointer();
  }

  #bindPointer() {
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const canvas = this.sm.renderer.domElement;
    const hits = [...this.floors.values()].map((f) => f.hit);
    let downAt = null;

    const pick = (e) => {
      const rect = canvas.getBoundingClientRect();
      pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, this.sm.camera);
      return raycaster.intersectObjects(hits, false)[0]?.object.userData.floor ?? null;
    };

    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      this.setHovered(pick(e));
    });
    canvas.addEventListener('pointerleave', () => this.setHovered(null));
    // Distingue "clic" de "arrastrar para girar": solo navega si el puntero casi no se movió.
    canvas.addEventListener('pointerdown', (e) => (downAt = [e.clientX, e.clientY]));
    canvas.addEventListener('pointerup', (e) => {
      if (!downAt) return;
      const moved = Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]);
      downAt = null;
      if (moved > 6) return;
      const floor = pick(e);
      if (floor) this.onFloorClick?.(floor);
    });
  }

  setHovered(n) {
    if (this.hovered === n) return;
    this.hovered = n;
    this.sm.renderer.domElement.style.cursor = n ? 'pointer' : '';
    this.#refresh();
  }

  setSelected(n) {
    this.selected = n;
    this.#refresh();
  }

  /** Muestra u oculta las etiquetas de los pisos. */
  setLabelsVisible(visible) {
    for (const f of this.floors.values()) f.label.visible = visible;
  }

  #refresh() {
    for (const [n, f] of this.floors) {
      const active = n === this.selected;
      const hover = n === this.hovered;
      f.ringMat.opacity = active ? 1 : hover ? 0.75 : 0.35;
      f.ring.scale.setScalar(active ? 1.03 : 1);
      f.el.classList.toggle('is-active', active);
      f.el.classList.toggle('is-hover', hover);
    }
  }

  /** Destello del anillo de un piso: verde (éxito) o rojo (fallo). */
  async flash(n, type) {
    const f = this.floors.get(n);
    if (!f) return;
    const original = new THREE.Color(f.layer.color);
    const target = new THREE.Color(type === 'success' ? '#22c55e' : '#ef4444');
    f.ringMat.color.copy(target);
    f.ringMat.opacity = 1;
    for (let i = 0; i < 3; i++) {
      await tween({ duration: 0.25, onUpdate: (t) => f.ring.scale.setScalar(1 + 0.06 * Math.sin(t * Math.PI)) });
    }
    await tween({ duration: 0.8, onUpdate: (t) => f.ringMat.color.lerpColors(target, original, t) });
    this.#refresh();
  }
}
