# NetworkLow Tower — Torre Interactiva del Modelo OSI

Sitio web educativo en 3D (Animación Digital · UTP · Grupo 5). El Modelo OSI se representa
como una torre de siete pisos: la **Capa 7 (Aplicación)** arriba y la **Capa 1 (Física)** en la
planta baja. Una **cápsula de datos** recorre la columna central: baja encapsulando y sube
desencapsulando. En cada piso se pueden simular escenarios de éxito y de fallo.

## Requisitos

- [Node.js](https://nodejs.org/) 18 o superior (incluye `npm`).
- Un navegador con WebGL (Chrome, Edge, Firefox o Safari actuales).

## Ejecutar localmente

```bash
npm install        # solo la primera vez: descarga three y vite
npm run dev        # servidor de desarrollo → http://localhost:5173
```

`npm run dev` recarga la página automáticamente al guardar cambios o al copiar un modelo nuevo.

Para generar la versión final (estática):

```bash
npm run build      # crea la carpeta dist/
npm run preview    # sirve dist/ en http://localhost:4173 para probarla
npm run smoke:models  # prueba en Chromium que la torre y los 7 pisos (GLB) cargan y se animan
```

La carpeta `dist/` se puede copiar a cualquier servidor web. **No se puede abrir con doble clic**
(`file://`): los navegadores bloquean la carga de modelos `.glb` sin un servidor.

## Secciones del sitio

| Ruta | Contenido |
| --- | --- |
| `#/` | Vista exterior de la torre y menú principal |
| `#/capa/7` … `#/capa/1` | Un piso por capa: explicación, dispositivos y escenarios de éxito/fallo |
| `#/transmision` | Transmisión completa: encapsulamiento (7→1) y desencapsulamiento (1→7) |
| `#/galeria` | Galería de modelos, con su estado (GLB final o placeholder) |
| `#/creditos` | Equipo, herramientas y licencias de modelos externos |

## Estructura del proyecto

```
├── index.html              Estructura de la página (barra, riel de capas, escena, panel)
├── public/assets/          ← CARPETAS PARA INTEGRAR EL TRABAJO DEL EQUIPO
│   ├── models/             Modelos .glb (tower, devices, characters, external)
│   ├── audio/              Sonidos (ui, sfx, ambient)
│   ├── textures/           Texturas/HDRI sueltas
│   └── images/             Imágenes de la galería y del storyboard
├── blender/                Archivos fuente .blend (opcional)
├── docs/evidence/          Capturas de evidencia por sesión
└── src/
    ├── main.js             Arranque: escena → modelos → navegación
    ├── core/               eventBus (eventos), router (secciones #/), tween (animación por tiempo)
    ├── data/               Contenido: layers.js (textos de las capas), assetManifest.js (modelos), credits.js
    ├── scene/              Three.js: SceneManager, camera, lights, assetLoader, placeholders, tower, capsule
    ├── interaction/        Respuesta a los escenarios (punto de extensión de interactividad)
    ├── ui/                 Secciones del panel: home, layerPanel, transmission, gallery, credits
    └── styles/             CSS: variables, base, layout (responsivo), panels
```

## Cómo integrar modelos de Blender

1. Exportar desde Blender: **Archivo → Exportar → glTF 2.0 (.glb)** con:
   - Formato: **glTF Binary (.glb)**
   - Incluir: *Selected Objects* (solo el modelo), **+Y Up** activado
   - Transform: aplicar transformaciones antes (Ctrl+A → *All Transforms*)
   - Animation: activado si el modelo tiene animaciones (ver nombres de clips abajo)
   - Compresión Draco: opcional (el sitio la soporta)
2. Guardar el archivo con el **nombre exacto** que indica `src/data/assetManifest.js`
   (por ejemplo `public/assets/models/devices/router.glb`).
3. Recargar la página. El modelo reemplaza al placeholder automáticamente; la galería lo marca como **GLB**.

Convenciones de escala y posición:

- 1 unidad = 1 metro. Cada piso mide **3 m** de alto; la torre tiene radio ≈ **5 m**.
- El origen del modelo debe estar en la base (los pies del objeto en y = 0).
- `torre.glb` debe tener el origen en el centro de la base, con el piso 1 en y = 0 y la columna
  central (por donde pasa la cápsula) libre en x = 0, z = 0 con radio ≈ 1 m.
- La posición de cada dispositivo dentro de su piso se ajusta en `assetManifest.js` (`position`, `rotationY`, `scale`).

### Nombres de clips de animación

| Clip | Cuándo se reproduce |
| --- | --- |
| `exito` | Al pulsar "Simular éxito" en la capa del piso donde está el modelo |
| `fallo` | Al pulsar "Simular fallo" en esa capa |
| `flotar` | En bucle, solo en la cápsula (`capsula.glb`) |

Los clips se crean en el Action Editor / NLA Editor de Blender; el nombre de la acción es el nombre del clip en el GLB.

## Eventos disponibles (para interactividad y audio)

Los módulos se comunican con un bus de eventos (`src/core/eventBus.js`). Para agregar sonido u otros
efectos no hace falta modificar el código existente: basta con suscribirse.

```js
import { bus } from './core/eventBus.js';
bus.on('scenario:run', ({ layer, type }) => { /* reproducir tono u alarma */ });
```

| Evento | Datos | Se emite cuando… |
| --- | --- | --- |
| `app:start` | — | El usuario pulsa "Comenzar" (primera interacción: aquí se puede activar el audio) |
| `route:change` | `{ name, layer?, previous }` | Cambia la sección |
| `scenario:run` | `{ layer, type }` (`'success'`/`'fail'`) | Se pulsa un botón de escenario |
| `scenario:end` | `{ layer, type }` | Termina la respuesta visual del escenario |
| `capsule:move-start` | `{ from, to }` | La cápsula empieza a moverse |
| `capsule:move-end` | `{ floor }` | La cápsula llega a un piso |
| `transmission:start` | — | Empieza la transmisión completa |
| `transmission:step` | `{ phase, layer }` (`'down'`, `'medium'`, `'up'`) | La cápsula procesa una capa |
| `transmission:done` | — | Los datos llegan a la aplicación destino |
| `audio:toggle` | `{ muted }` | Se pulsa el botón de sonido de la barra superior |

Para simulaciones específicas de una capa (por ejemplo el agotamiento del TTL en la Capa 3) se puede
registrar un manejador con `registerScenario(3, 'fail', async (ctx) => { ... })` desde `src/interaction/scenarios.js`.

En la consola del navegador, `window.networkLow` da acceso a la escena, la cámara, la torre, la cápsula y los modelos cargados.

## Equipo

| Integrante | Responsabilidad |
| --- | --- |
| César Aedo | Rigging, video |
| Ivan Anselmi | Página web, Three.js |
| Abimael Jaén | Interactividad, documentación |
| Angie Valdés | Storyboard, modelado, materiales |
| Romulo Valiente | Keyframes, física |
