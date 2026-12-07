/**
 * Bus de eventos (publicar/suscribir).
 *
 * Permite que las partes del equipo se comuniquen sin importarse entre sí:
 * la interfaz EMITE un evento y quien le interese (audio, animaciones) lo ESCUCHA.
 *
 *   import { bus } from './core/eventBus.js';
 *   bus.on('scenario:run', ({ layer, type }) => { ... });
 *   bus.emit('scenario:run', { layer: 3, type: 'fail' });
 *
 * Lista completa de eventos en README.md → "Eventos disponibles".
 */
class EventBus {
  #target = new EventTarget();

  /** Suscribe `handler(detail)`. Devuelve una función para cancelar la suscripción. */
  on(name, handler) {
    const listener = (e) => handler(e.detail);
    this.#target.addEventListener(name, listener);
    return () => this.#target.removeEventListener(name, listener);
  }

  /** Igual que on(), pero se ejecuta una sola vez. */
  once(name, handler) {
    const off = this.on(name, (detail) => {
      off();
      handler(detail);
    });
    return off;
  }

  emit(name, detail = {}) {
    if (import.meta.env.DEV) console.debug(`[bus] ${name}`, detail);
    this.#target.dispatchEvent(new CustomEvent(name, { detail }));
  }
}

export const bus = new EventBus();
