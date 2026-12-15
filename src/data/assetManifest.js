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
 *  - Unidades: 1 unidad = 1 metro. Altura de cada piso = FLOOR_HEIGHT (≈ 3 m, medida de Torre_OSI.blend).
 *  - `floor`: piso donde se coloca (1-7). null = en la planta exterior, al pie de la torre.
 *  - `position`: [x, y, z] RELATIVO al suelo de ese piso (o al suelo exterior si floor es null).
 *  - `rotationY`: rotación en grados alrededor del eje vertical.
 *  - `scale`: escala uniforme (al modelo real y también a su placeholder).
 *  - Clips de animación con nombre `exito` / `fallo` se reproducen en los escenarios de su piso.
 *  - `alignTo`: nombre de un nodo del GLB cuyo borde inferior se lleva al suelo del piso
 *    (los .glb de cada capa se exportaron a alturas distintas; así no importa).
 *  - `towerNode`: nodo de torre.glb que este modelo reemplaza (se oculta para no duplicar paredes).
 *  - `loopAll`: reproduce en bucle todas las animaciones del GLB, sincronizadas en un solo clip.
 */

// Medidas tomadas de blender/Torre_OSI.blend: base de 0,2 m, pisos de 4,5 × 4,5 m cada 2,99 m.
export const FLOOR_HEIGHT = 2.99;
export const FLOOR_COUNT = 7;
/** Radio del círculo que envuelve la torre (media diagonal del piso ≈ 3,18 m + margen). */
export const TOWER_RADIUS = 3.5;
/** Altura del suelo del piso 1 (encima de la plataforma base). */
export const TOWER_BASE_Y = 0.19;

/** Altura (y) del suelo de un piso 1-7. */
export const floorBaseY = (floor) => TOWER_BASE_Y + (floor - 1) * FLOOR_HEIGHT;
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
    // Los pisos de Blender ocupan el centro de la sala hasta ≈ 1,5 m de alto (canal de
    // sesión de la capa 5), así que la cápsula viaja pequeña y cerca del techo.
    position: [0, 1.75, 0],
    scale: 0.5,
    placeholder: { type: 'capsule', color: '#5eead4' },
    author: 'Angie Valdés',
  },


  // ---------- Pisos completos (un .glb por capa, con su sala y dispositivos) ----------
  {
    id: 'capa-1',
    name: 'Piso 1: Física',
    category: 'Piso',
    file: 'floors/capa-1.glb',
    floor: 1,
    position: [0, 0, 0],
    alignTo: 'Piso_1_Fisica',
    towerNode: 'Piso_1_Fisica',
    loopAll: true,
    placeholder: { type: 'none' },
    author: 'Grupo 5',
  },
  {
    id: 'capa-2',
    name: 'Piso 2: Enlace de Datos',
    category: 'Piso',
    file: 'floors/capa-2.glb',
    floor: 2,
    position: [0, 0, 0],
    alignTo: 'Piso_1_Fisica',
    towerNode: 'Piso_2_Enlace_Datos',
    loopAll: true,
    placeholder: { type: 'none' },
    author: 'Grupo 5',
  },
  {
    id: 'capa-3',
    name: 'Piso 3: Red',
    category: 'Piso',
    file: 'floors/capa-3.glb',
    floor: 3,
    position: [0, 0, 0],
    alignTo: 'Piso_1_Fisica',
    towerNode: 'Piso_3_Red',
    loopAll: true,
    placeholder: { type: 'none' },
    author: 'Grupo 5',
  },
  {
    id: 'capa-4',
    name: 'Piso 4: Transporte',
    category: 'Piso',
    file: 'floors/capa-4.glb',
    floor: 4,
    position: [0, 0, 0],
    alignTo: 'Piso_1_Fisica',
    towerNode: 'Piso_4_Transporte',
    loopAll: true,
    placeholder: { type: 'none' },
    author: 'Grupo 5',
  },
  {
    id: 'capa-5',
    name: 'Piso 5: Sesión',
    category: 'Piso',
    file: 'floors/capa-5.glb',
    floor: 5,
    position: [0, 0, 0],
    alignTo: 'Piso_1_Fisica',
    towerNode: 'Piso_5_Sesion',
    loopAll: true,
    placeholder: { type: 'none' },
    author: 'Grupo 5',
  },
  {
    id: 'capa-6',
    name: 'Piso 6: Presentación',
    category: 'Piso',
    file: 'floors/capa-6.glb',
    floor: 6,
    position: [0, 0, 0],
    alignTo: 'Piso_1_Fisica',
    towerNode: 'Piso_6_Presentacion',
    loopAll: true,
    placeholder: { type: 'none' },
    author: 'Grupo 5',
  },
  {
    id: 'capa-7',
    name: 'Piso 7: Aplicación',
    category: 'Piso',
    file: 'floors/capa-7.glb',
    floor: 7,
    position: [0, 0, 0],
    alignTo: 'Piso_1_Fisica',
    towerNode: 'Piso_7_Aplicacion',
    loopAll: true,
    placeholder: { type: 'none' },
    author: 'Grupo 5',
  },

  // ---------- Dispositivos por piso ----------
  // Si el piso completo (capa-N.glb) carga, estos se ocultan: ya vienen dentro de ese .glb.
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
