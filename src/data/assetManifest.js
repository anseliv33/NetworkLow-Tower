/**
 * Manifiesto de modelos 3D.
 *
 * Esta es la ÚNICA lista que hay que tocar para integrar los modelos del equipo.
 * Cómo funciona:
 *  1. Para cada entrada, assetLoader.js intenta descargar `file` desde public/assets/models/.
 *  2. Si el .glb existe, se usa el modelo real (con sus animaciones).
 *  3. Si no existe (404), se construye el `placeholder` descrito aquí, así el sitio siempre funciona.
 *
 * Convenciones (ver README.md):
 *  - Unidades: 1 unidad = 1 metro. Altura de cada piso = FLOOR_HEIGHT (3 m).
 *  - `floor`: piso donde se coloca (1-7). null = en la planta exterior, al pie de la torre.
 *  - `position`: [x, y, z] RELATIVO al suelo de ese piso (o al suelo exterior si floor es null).
 *  - `rotationY`: rotación en grados alrededor del eje vertical.
 *  - `scale`: escala uniforme aplicada al modelo real (los placeholders ya tienen tamaño).
 *  - Clips de animación con nombre `exito` / `fallo` se reproducen en los escenarios de su piso.
 */

export const FLOOR_HEIGHT = 3;
export const FLOOR_COUNT = 7;
export const TOWER_RADIUS = 5;

/** Altura (y) del suelo de un piso 1-7. */
export const floorBaseY = (floor) => (floor - 1) * FLOOR_HEIGHT;
/** Altura (y) del centro de un piso 1-7. */
export const floorCenterY = (floor) => floorBaseY(floor) + FLOOR_HEIGHT / 2;

export const MODELS = [
  // ---------- Torre y cápsula ----------
  {
    id: 'torre',
    name: 'Torre modular de siete pisos',
    category: 'Escenario',
    file: 'tower/torre.glb',
    floor: null,
    position: [0, 0, 0],
    placeholder: { type: 'tower' },
    author: 'Angie Valdés',
  },
  {
    id: 'capsula',
    name: 'Cápsula de datos',
    category: 'Dispositivo',
    file: 'devices/capsula.glb',
    floor: 7,
    position: [0, 0.3, 0],
    placeholder: { type: 'capsule', color: '#5eead4' },
    author: 'Angie Valdés',
  },

  // ---------- Dispositivos por piso ----------
  {
    id: 'servidor',
    name: 'Servidor',
    category: 'Dispositivo',
    file: 'devices/servidor.glb',
    floor: 7,
    position: [2.8, 0, 1.2],
    rotationY: -60,
    placeholder: { type: 'box', size: [1, 2, 1], color: '#e5484d' },
    author: 'Angie Valdés',
  },
  {
    id: 'modulo-tls',
    name: 'Módulo de cifrado TLS',
    category: 'Dispositivo',
    file: 'devices/modulo-tls.glb',
    floor: 6,
    position: [2.8, 0, 1.2],
    placeholder: { type: 'lock', color: '#f76b15' },
    author: 'Angie Valdés',
  },
  {
    id: 'tunel-sesion',
    name: 'Túnel de sesión',
    category: 'Dispositivo',
    file: 'devices/tunel-sesion.glb',
    floor: 5,
    position: [2.6, 1.2, 1.2],
    rotationY: 30,
    placeholder: { type: 'torus', color: '#ffc53d' },
    author: 'Angie Valdés',
  },
  {
    id: 'segmento-tcp',
    name: 'Segmento TCP',
    category: 'Dispositivo',
    file: 'devices/segmento-tcp.glb',
    floor: 4,
    position: [2.8, 0.6, 1.2],
    placeholder: { type: 'box', size: [1.4, 0.6, 0.9], color: '#46a758' },
    author: 'Angie Valdés',
  },
  {
    id: 'router',
    name: 'Router',
    category: 'Dispositivo',
    file: 'devices/router.glb',
    floor: 3,
    position: [2.8, 0, 1.4],
    placeholder: { type: 'router', color: '#0090ff' },
    author: 'Angie Valdés / César Aedo (rigging)',
  },
  {
    id: 'firewall',
    name: 'Firewall con compuerta de control',
    category: 'Dispositivo',
    file: 'devices/firewall.glb',
    floor: 3,
    position: [1.2, 0, 2.9],
    rotationY: -20,
    placeholder: { type: 'wall', color: '#c2410c' },
    author: 'Angie Valdés / César Aedo (rigging)',
  },
  {
    id: 'switch',
    name: 'Switch con rechazo por error de CRC',
    category: 'Dispositivo',
    file: 'devices/switch.glb',
    floor: 2,
    position: [2.8, 0, 1.2],
    placeholder: { type: 'box', size: [1.8, 0.4, 1], color: '#8e4ec6' },
    author: 'Angie Valdés',
  },
  {
    id: 'cable',
    name: 'Cable de red',
    category: 'Dispositivo',
    file: 'devices/cable.glb',
    floor: 1,
    position: [2.6, 0.2, 1.2],
    placeholder: { type: 'cable', color: '#3b82f6' },
    author: 'Angie Valdés',
  },

  // ---------- Personajes ----------
  {
    id: 'usuario-emisor',
    name: 'Usuario emisor',
    category: 'Personaje',
    file: 'characters/usuario-emisor.glb',
    floor: null,
    position: [-7.5, 0, 4],
    rotationY: 60,
    placeholder: { type: 'human', color: '#38bdf8' },
    author: 'MakeHuman + Mixamo (César Aedo)',
  },
  {
    id: 'administrador',
    name: 'Administrador de red',
    category: 'Personaje',
    file: 'characters/administrador.glb',
    floor: null,
    position: [7.5, 0, 4],
    rotationY: -60,
    placeholder: { type: 'human', color: '#fbbf24' },
    author: 'MakeHuman + Rigify (César Aedo)',
  },
  {
    id: 'manos',
    name: 'Manos humanas articuladas',
    category: 'Personaje',
    file: 'characters/manos.glb',
    floor: null,
    position: [-6.2, 1.1, 5.6],
    placeholder: { type: 'hands', color: '#f5c6a5' },
    author: 'Rigify (César Aedo)',
  },

  // ---------- Modelos externos ----------
  {
    id: 'rack',
    name: 'Rack de telecomunicaciones',
    category: 'Externo',
    file: 'external/rack.glb',
    floor: 1,
    position: [-2.8, 0, 1.4],
    rotationY: 60,
    placeholder: { type: 'box', size: [0.9, 2.2, 0.9], color: '#334155' },
    author: 'Externo',
    license: 'Pendiente de registrar',
  },
  {
    id: 'estacion-trabajo',
    name: 'Estación de trabajo',
    category: 'Externo',
    file: 'external/estacion-trabajo.glb',
    floor: null,
    position: [8.5, 0, 6],
    rotationY: -60,
    placeholder: { type: 'box', size: [1.8, 0.8, 0.9], color: '#475569' },
    author: 'Externo',
    license: 'Pendiente de registrar',
  },
  {
    id: 'monitor',
    name: 'Monitor de consola',
    category: 'Externo',
    file: 'external/monitor.glb',
    floor: null,
    position: [8.6, 0.8, 6],
    rotationY: -60,
    placeholder: { type: 'box', size: [1, 0.65, 0.08], color: '#0f172a' },
    author: 'Externo',
    license: 'Pendiente de registrar',
  },
  {
    id: 'silla',
    name: 'Silla de operador',
    category: 'Externo',
    file: 'external/silla.glb',
    floor: null,
    position: [7.6, 0, 7.1],
    rotationY: -60,
    placeholder: { type: 'box', size: [0.6, 1, 0.6], color: '#1e293b' },
    author: 'Externo',
    license: 'Pendiente de registrar',
  },
  {
    id: 'cables-complementarios',
    name: 'Cables complementarios',
    category: 'Externo',
    file: 'external/cables.glb',
    floor: 1,
    position: [-2.2, 0.05, 2.4],
    placeholder: { type: 'cable', color: '#94a3b8' },
    author: 'Externo',
    license: 'Pendiente de registrar',
  },
];

/** Carpeta base de los modelos (respeta la `base` de Vite). */
export const MODELS_BASE_URL = `${import.meta.env.BASE_URL}assets/models/`;
