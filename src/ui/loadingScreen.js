/**
 * Pantalla de carga.
 * Muestra el progreso de los modelos y espera un clic en "Comenzar".
 * Ese clic es la "primera interacción del usuario" que los navegadores exigen
 * antes de permitir reproducir audio; por eso se emite `app:start` en el bus.
 */
import { bus } from '../core/eventBus.js';

const root = document.getElementById('loading');
const bar = document.getElementById('loading-bar');
const status = document.getElementById('loading-status');
const startBtn = document.getElementById('start-btn');

export function setProgress(loaded, total) {
  const pct = total ? Math.round((loaded / total) * 100) : 0;
  bar.style.width = `${pct}%`;
  bar.parentElement.setAttribute('aria-valuenow', String(pct));
  status.textContent = `Cargando modelos… ${loaded}/${total}`;
}

/** Habilita "Comenzar" y resuelve cuando el usuario lo pulsa. */
export function waitForStart(summary) {
  status.textContent = summary;
  startBtn.disabled = false;
  startBtn.focus();
  return new Promise((resolve) => {
    startBtn.addEventListener(
      'click',
      () => {
        root.classList.add('is-hidden');
        setTimeout(() => root.remove(), 600);
        bus.emit('app:start');
        resolve();
      },
      { once: true },
    );
  });
}

export function showError(message) {
  status.textContent = message;
  status.classList.add('is-error');
}
