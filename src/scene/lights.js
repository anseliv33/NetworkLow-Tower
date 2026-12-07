/**
 * Iluminación y entorno.
 *  - HemisphereLight: luz ambiental de cielo/suelo, evita sombras totalmente negras.
 *  - DirectionalLight: "sol" que proyecta sombras.
 *  - Suelo + cuadrícula: dan referencia espacial (sala de servidores).
 */
import * as THREE from 'three';

export function setupEnvironment(scene) {
  const hemi = new THREE.HemisphereLight('#cfe3ff', '#1c2333', 1.2);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight('#ffffff', 2.4);
  sun.position.set(18, 32, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -16;
  sun.shadow.camera.right = 16;
  sun.shadow.camera.top = 28;
  sun.shadow.camera.bottom = -6;
  sun.shadow.camera.far = 80;
  sun.shadow.bias = -0.0005;
  sun.target.position.set(0, 10, 0);
  scene.add(sun, sun.target);

  const rim = new THREE.DirectionalLight('#5eead4', 0.8);
  rim.position.set(-20, 12, -18);
  scene.add(rim);

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(60, 64),
    new THREE.MeshStandardMaterial({ color: '#111a2b', roughness: 0.95 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.75;
  ground.receiveShadow = true;
  scene.add(ground);

  const grid = new THREE.GridHelper(120, 60, '#1f3b5c', '#16263b');
  grid.position.y = -0.74;
  scene.add(grid);

  return { hemi, sun, rim, ground };
}
