/**
 * Cápsula de datos: el "ascensor" que recorre la columna central de la torre.
 *
 *  - moveTo(piso): desplaza la cápsula al piso indicado con aceleración y frenado suaves.
 *  - Mientras está quieta "flota" levemente (animación procedural en el bucle de render).
 *  - Emite eventos para que el audio (sonido mecánico) se sincronice con el movimiento.
 *
 * Si el modelo real (devices/capsula.glb) trae un clip llamado `flotar`, se reproduce en bucle.
 */
import { bus } from '../core/eventBus.js';
import { tween } from '../core/tween.js';
import { floorBaseY } from '../data/assetManifest.js';
import { playClip } from './assetLoader.js';

export class Capsule {
  constructor(sceneManager, asset, startFloor = 7) {
    // Altura sobre el suelo de cada piso: la de `position` en el manifiesto.
    this.offsetY = asset.entry.position?.[1] ?? 0.3;
    this.asset = asset;
    this.object = asset.object;
    this.floor = startFloor;
    this.moving = false;
    this.object.position.set(0, floorBaseY(startFloor) + this.offsetY, 0);
    this.baseY = this.object.position.y;

    playClip(asset, 'flotar', { loop: true });

    sceneManager.onUpdate((dt, t) => {
      if (this.moving) return;
      this.object.position.y = this.baseY + Math.sin(t * 2) * 0.08;
      this.object.rotation.y += dt * 0.6;
    });
  }

  /**
   * Mueve la cápsula al piso `floor`. Duración proporcional a la distancia.
   * Si ya va hacia ese piso, espera ese mismo viaje; si va hacia otro, lo cancela
   * y sale desde donde esté (nunca hay dos movimientos compitiendo).
   * @returns {Promise<boolean>} false si el movimiento fue cancelado.
   */
  moveTo(floor, { secondsPerFloor = 0.55, signal } = {}) {
    if (this.trip?.floor === floor) return this.trip.promise;
    const to = floorBaseY(floor) + this.offsetY;
    if (!this.trip && Math.abs(this.baseY - to) < 0.01) return Promise.resolve(true);

    this.trip?.controller.abort();
    const controller = new AbortController();
    const combined = signal ? AbortSignal.any([controller.signal, signal]) : controller.signal;
    const from = this.object.position.y;
    const distance = Math.max(Math.abs(to - from) / (floorBaseY(2) - floorBaseY(1)), 1);
    const fromFloor = this.floor;

    const promise = (async () => {
      this.moving = true;
      bus.emit('capsule:move-start', { from: fromFloor, to: floor });
      const finished = await tween({
        duration: Math.max(0.6, distance * secondsPerFloor),
        signal: combined,
        onUpdate: (t) => (this.object.position.y = from + (to - from) * t),
      });
      if (this.trip?.controller !== controller) return finished; // otro viaje lo reemplazó
      this.trip = null;
      this.moving = false;
      this.baseY = this.object.position.y;
      if (!finished) return false;
      this.floor = floor;
      this.baseY = to;
      bus.emit('capsule:move-end', { floor });
      return true;
    })();

    this.trip = { floor, controller, promise };
    return promise;
  }
}
