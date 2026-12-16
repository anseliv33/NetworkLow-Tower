/**
 * Respuesta por defecto a los escenarios de éxito/fallo.
 *
 * Escucha `scenario:run` (lo emiten los botones del panel de cada capa) y:
 *  0. Si es un fallo y la capa tiene cinemática (fallos/capa-N-fallo.glb), la reproduce a
 *     pantalla completa (src/ui/failCinematic.js); la torre queda en pausa detrás y al cerrar sigue:
 *  1. Lleva la cápsula al piso de la capa.
 *  2. Reproduce el clip `exito` o `fallo` en los modelos de ese piso, si el GLB lo trae
 *     (clips creados en Blender con Action Editor / NLA Editor).
 *  3. Hace destellar el anillo del piso (verde/rojo) y muestra la explicación técnica.
 *  4. Emite `scenario:end` al terminar.
 *
 * ─── Punto de extensión (Interactividad / Audio) ──────────────────────────────
 * Para agregar sonidos o efectos sin tocar este archivo, suscribirse al bus:
 *
 *   bus.on('scenario:run', ({ layer, type }) => playSound(type === 'success' ? 'tono-ok' : 'alarma'));
 *   bus.on('capsule:move-start', () => playSound('capsula-mecanico'));
 *
 * Simulaciones dinámicas en Three.js (p. ej. agotamiento del TTL en la Capa 3)
 * se pueden añadir registrando un manejador con registerScenario(layer, type, fn).
 */
import { bus } from '../core/eventBus.js';
import { wait } from '../core/tween.js';
import { MODELS } from '../data/assetManifest.js';
import { getLayer } from '../data/layers.js';
import { playClip } from '../scene/assetLoader.js';
import { playFailCinematic } from '../ui/failCinematic.js';
import { showScenarioResult } from '../ui/layerPanel.js';

const custom = new Map(); // "3:fail" → async fn(ctx)

/** Registra una simulación específica para una capa y tipo ('success' | 'fail'). */
export function registerScenario(layer, type, fn) {
  custom.set(`${layer}:${type}`, fn);
}

export function initScenarios({ sm, assets, capsule, tower }) {
  let busy = false;

  bus.on('scenario:run', async ({ layer, type }) => {
    if (busy) return;
    busy = true;
    try {
      const arrived = capsule.moveTo(layer);
      if (type === 'fail') {
        const l = getLayer(layer);
        await playFailCinematic(layer, { title: l?.scenarios.fail.title, accent: l?.color, sm });
        // Si el usuario salió de la capa con la cinemática abierta (atrás, otro piso…), no se
        // muestra el resultado de esta capa encima de otra sección.
        if (location.hash !== `#/capa/${layer}`) return;
      }
      await arrived;

      const floorAssets = MODELS.filter((m) => m.floor === layer).map((m) => assets.get(m.id));
      const clip = type === 'success' ? 'exito' : 'fallo';
      const played = floorAssets.some((a) => playClip(a, clip));

      const handler = custom.get(`${layer}:${type}`);
      const flash = tower.flash(layer, type);
      if (handler) await handler({ layer, type, assets, capsule, tower });
      else await wait(played ? 1.5 : 0.6);
      await flash;

      showScenarioResult(layer, type);
      bus.emit('scenario:end', { layer, type });
    } finally {
      busy = false;
    }
  });
}
