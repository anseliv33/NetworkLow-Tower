/**
 * Interpolación simple en el tiempo (tween) basada en requestAnimationFrame.
 *
 * tween({ duration: 1.2, onUpdate: (t) => { ... } }) llama a onUpdate con t de 0 a 1
 * (ya suavizado por `easing`) y devuelve una Promesa que se resuelve al terminar.
 * Se usa para el vuelo de la cámara y el desplazamiento de la cápsula.
 */
export const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function tween({ duration = 1, easing = easeInOutCubic, onUpdate, signal } = {}) {
  return new Promise((resolve) => {
    const start = performance.now();
    function frame(now) {
      if (signal?.aborted) return resolve(false);
      const raw = Math.min((now - start) / (duration * 1000), 1);
      onUpdate(easing(raw));
      if (raw < 1) requestAnimationFrame(frame);
      else resolve(true);
    }
    requestAnimationFrame(frame);
  });
}

export const wait = (seconds, signal) =>
  new Promise((resolve) => {
    const id = setTimeout(() => resolve(true), seconds * 1000);
    signal?.addEventListener('abort', () => {
      clearTimeout(id);
      resolve(false);
    });
  });
