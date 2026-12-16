/**
 * Geometría provisional (placeholders).
 *
 * Mientras el equipo de modelado no entregue los .glb, assetLoader.js construye
 * estas figuras simples con primitivas de Three.js. Tienen el mismo tamaño
 * aproximado y la misma posición que tendrán los modelos reales.
 */
import * as THREE from 'three';
import { LAYERS } from '../data/layers.js';
import { FLOOR_COUNT, FLOOR_HEIGHT, TOWER_RADIUS, floorBaseY } from '../data/assetManifest.js';

const mat = (color, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.2, ...extra });

function shadowed(obj) {
  obj.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return obj;
}

/** Torre de 7 pisos: losas, paredes de vidrio, franja de color por capa, columna central y techo. */
export function createTowerPlaceholder() {
  const tower = new THREE.Group();
  tower.name = 'torre-placeholder';

  const slabGeo = new THREE.CylinderGeometry(TOWER_RADIUS + 0.2, TOWER_RADIUS + 0.2, 0.25, 48);
  const glassGeo = new THREE.CylinderGeometry(TOWER_RADIUS, TOWER_RADIUS, FLOOR_HEIGHT - 0.25, 48, 1, true);
  const bandGeo = new THREE.CylinderGeometry(TOWER_RADIUS + 0.25, TOWER_RADIUS + 0.25, 0.3, 48, 1, true);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#9cc9ff',
    transparent: true,
    opacity: 0.12,
    roughness: 0.05,
    metalness: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  for (let n = 1; n <= FLOOR_COUNT; n++) {
    const layer = LAYERS.find((l) => l.number === n);
    const y = floorBaseY(n);

    const slab = new THREE.Mesh(slabGeo, mat('#d7dce4'));
    slab.position.y = y - 0.125;
    tower.add(slab);

    const glass = new THREE.Mesh(glassGeo, glassMat);
    glass.position.y = y + (FLOOR_HEIGHT - 0.25) / 2;
    glass.castShadow = false;
    tower.add(glass);

    const band = new THREE.Mesh(
      bandGeo,
      mat(layer.color, { emissive: layer.color, emissiveIntensity: 0.25, side: THREE.DoubleSide }),
    );
    band.position.y = y + 0.05;
    tower.add(band);
  }

  // Losa superior + techo cónico + antena.
  const topY = floorBaseY(FLOOR_COUNT + 1);
  const topSlab = new THREE.Mesh(slabGeo, mat('#d7dce4'));
  topSlab.position.y = topY - 0.125;
  tower.add(topSlab);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(TOWER_RADIUS + 0.6, 2.2, 48), mat('#64748b'));
  roof.position.y = topY + 1.1;
  tower.add(roof);

  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 2.5, 8), mat('#cbd5e1'));
  antenna.position.y = topY + 3.4;
  tower.add(antenna);

  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 16, 16),
    mat('#ef4444', { emissive: '#ef4444', emissiveIntensity: 1.5 }),
  );
  beacon.position.y = topY + 4.7;
  beacon.name = 'beacon';
  tower.add(beacon);

  // Columna central de vidrio por donde viaja la cápsula (el "ascensor").
  const shaftHeight = FLOOR_COUNT * FLOOR_HEIGHT;
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.95, shaftHeight, 32, 1, true),
    new THREE.MeshPhysicalMaterial({
      color: '#5eead4',
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  shaft.position.y = shaftHeight / 2;
  tower.add(shaft);

  // Base / pedestal.
  const base = new THREE.Mesh(new THREE.CylinderGeometry(TOWER_RADIUS + 1, TOWER_RADIUS + 1.3, 0.5, 48), mat('#94a3b8'));
  base.position.y = -0.5;
  tower.add(base);

  return shadowed(tower);
}

/** Cápsula de datos (píldora brillante). */
function capsule(color) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.45, 0.7, 8, 24),
    mat(color, { emissive: color, emissiveIntensity: 0.35, metalness: 0.6, roughness: 0.25 }),
  );
  body.position.y = 0.8;
  g.add(body);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 12, 32), mat('#e2e8f0', { metalness: 0.9 }));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.8;
  g.add(ring);
  return g;
}

function box({ size = [1, 1, 1], color }) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(...size), mat(color));
  m.position.y = size[1] / 2;
  return m;
}

function router(color) {
  const g = new THREE.Group();
  const body = box({ size: [1.4, 0.35, 0.9], color });
  g.add(body);
  for (const x of [-0.5, 0.5]) {
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 8), mat('#1e293b'));
    ant.position.set(x, 0.75, -0.35);
    g.add(ant);
  }
  return g;
}

function wall(color) {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 4; j++) {
      const brick = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.28, 0.35), mat(j % 2 ? color : '#9a3412'));
      brick.position.set(-0.75 + j * 0.5 + (i % 2) * 0.12, 0.15 + i * 0.3, 0);
      g.add(brick);
    }
  }
  // Compuerta central (la que se animará en Blender).
  const gate = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, 0.05), mat('#fde68a', { metalness: 0.5 }));
  gate.position.set(0, 0.45, 0.2);
  gate.name = 'compuerta';
  g.add(gate);
  return g;
}

function lock(color) {
  const g = new THREE.Group();
  const body = box({ size: [0.9, 0.8, 0.4], color });
  g.add(body);
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.07, 12, 24, Math.PI), mat('#e2e8f0', { metalness: 0.9 }));
  shackle.position.y = 0.8;
  g.add(shackle);
  return g;
}

function torus(color) {
  const m = new THREE.Mesh(
    new THREE.TorusGeometry(0.8, 0.22, 16, 48),
    mat(color, { emissive: color, emissiveIntensity: 0.2 }),
  );
  return m;
}

function cable(color) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.9, 0, 0),
    new THREE.Vector3(-0.3, 0.25, 0.4),
    new THREE.Vector3(0.3, 0, -0.4),
    new THREE.Vector3(0.9, 0.2, 0),
  ]);
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.06, 8), mat(color)));
  for (const p of [curve.points[0], curve.points[3]]) {
    const plug = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.14), mat('#e2e8f0'));
    plug.position.copy(p);
    g.add(plug);
  }
  return g;
}

function human(color) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.9, 6, 16), mat(color));
  body.position.y = 0.95;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 20), mat('#f5c6a5'));
  head.position.y = 1.75;
  g.add(body, head);
  return g;
}

function hands(color) {
  const g = new THREE.Group();
  for (const x of [-0.25, 0.25]) {
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.22), mat(color));
    palm.position.x = x;
    g.add(palm);
    for (let f = 0; f < 4; f++) {
      const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.1, 4, 8), mat(color));
      finger.rotation.x = Math.PI / 2;
      finger.position.set(x - 0.07 + f * 0.047, 0, -0.17);
      g.add(finger);
    }
  }
  return g;
}

const FACTORIES = {
  tower: () => createTowerPlaceholder(),
  capsule: (s) => capsule(s.color),
  box: (s) => box(s),
  router: (s) => router(s.color),
  wall: (s) => wall(s.color),
  lock: (s) => lock(s.color),
  torus: (s) => torus(s.color),
  cable: (s) => cable(s.color),
  human: (s) => human(s.color),
  hands: (s) => hands(s.color),
  // Sin figura provisional (p. ej. pisos completos: la torre placeholder ya los dibuja).
  none: () => new THREE.Group(),
};

/** Crea el placeholder descrito por `spec` (ver assetManifest.js). */
export function createPlaceholder(spec = {}) {
  const factory = FACTORIES[spec.type] ?? FACTORIES.box;
  const obj = factory({ color: '#9ca3af', ...spec });
  obj.userData.isPlaceholder = true;
  return shadowed(obj);
}
