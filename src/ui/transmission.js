/**
 * Transmisión completa de extremo a extremo (#/transmision).
 *
 * 1. Descenso 7 → 1 (emisor): en cada piso la cápsula recibe un encabezado nuevo
 *    (encapsulamiento). La "pila" del panel crece.
 * 2. Medio físico: los bits viajan al equipo destino.
 * 3. Ascenso 1 → 7 (receptor): en cada piso se retira el encabezado correspondiente
 *    (desencapsulamiento) hasta entregar los datos a la aplicación.
 *
 * Toda la secuencia se puede cancelar (AbortController) si el usuario cambia de sección.
 */
import { bus } from '../core/eventBus.js';
import { wait } from '../core/tween.js';
import { LAYERS, getLayer } from '../data/layers.js';
import { setPanel } from './panel.js';

let running = null;

export function stopTransmission() {
  running?.abort();
  running = null;
}

export function renderTransmission({ capsule, tower }) {
  const body = setPanel(`
    <p class="eyebrow">Extremo a extremo</p>
    <h2 class="panel__title">Transmisión completa</h2>
    <p>
      Observa cómo la cápsula baja por la torre agregando un encabezado en cada capa
      (<strong>encapsulamiento</strong>) y luego sube en el equipo destino retirándolos
      (<strong>desencapsulamiento</strong>).
    </p>
    <div class="tx">
      <div class="tx__status" id="tx-status">Listo para enviar.</div>
      <div class="tx__packet" id="tx-packet" aria-label="Contenido de la cápsula">
        <span class="chip chip--data">DATOS</span>
      </div>
      <ol class="tx__steps" id="tx-steps">
        ${LAYERS.map((l) => `<li data-layer="${l.number}" style="--layer-color:${l.color}">${l.number} · ${l.name}</li>`).join('')}
      </ol>
    </div>
    <div class="panel__actions">
      <button class="btn btn--primary" id="tx-start" type="button">▶ Iniciar transmisión</button>
      <button class="btn" id="tx-stop" type="button" disabled>■ Detener</button>
    </div>
  `);

  const startBtn = body.querySelector('#tx-start');
  const stopBtn = body.querySelector('#tx-stop');
  startBtn.addEventListener('click', () => run({ capsule, tower, body, startBtn, stopBtn }));
  stopBtn.addEventListener('click', () => {
    stopTransmission();
    body.querySelector('#tx-status').textContent = 'Transmisión detenida.';
    startBtn.disabled = false;
    stopBtn.disabled = true;
  });
}

async function run({ capsule, tower, body, startBtn, stopBtn }) {
  stopTransmission();
  const controller = new AbortController();
  running = controller;
  const { signal } = controller;

  const status = body.querySelector('#tx-status');
  const packet = body.querySelector('#tx-packet');
  const steps = body.querySelectorAll('#tx-steps li');
  const mark = (n, cls) => {
    for (const li of steps) li.classList.toggle(cls, Number(li.dataset.layer) === n);
  };
  const resetPacket = () => (packet.innerHTML = '<span class="chip chip--data">DATOS</span>');

  startBtn.disabled = true;
  stopBtn.disabled = false;
  resetPacket();
  for (const li of steps) li.classList.remove('is-done', 'is-current');

  bus.emit('transmission:start');
  status.textContent = 'Preparando la cápsula en la Capa 7…';
  if (!(await capsule.moveTo(7, { signal }))) return;

  // ---- Descenso: encapsulamiento ----
  for (let n = 7; n >= 1; n--) {
    if (!(await capsule.moveTo(n, { signal }))) return;
    const l = getLayer(n);
    tower.setSelected(n);
    mark(n, 'is-current');
    status.textContent = `Capa ${n} (${l.name}): se agrega el encabezado ${l.header}.`;
    const chip = document.createElement('span');
    chip.className = 'chip';
    chip.style.setProperty('--layer-color', l.color);
    chip.textContent = l.header;
    packet.prepend(chip);
    bus.emit('transmission:step', { phase: 'down', layer: n });
    if (!(await wait(0.9, signal))) return;
    steps[7 - n].classList.add('is-done');
  }

  status.textContent = 'Los bits viajan por el medio físico hasta el equipo destino…';
  bus.emit('transmission:step', { phase: 'medium', layer: 1 });
  if (!(await wait(1.4, signal))) return;
  for (const li of steps) li.classList.remove('is-done');

  // ---- Ascenso: desencapsulamiento ----
  for (let n = 1; n <= 7; n++) {
    if (!(await capsule.moveTo(n, { signal }))) return;
    const l = getLayer(n);
    tower.setSelected(n);
    mark(n, 'is-current');
    status.textContent = `Capa ${n} (${l.name}): se lee y retira el encabezado ${l.header}.`;
    if (!(await wait(0.6, signal))) return;
    packet.querySelector('.chip:not(.chip--data)')?.remove();
    bus.emit('transmission:step', { phase: 'up', layer: n });
    if (!(await wait(0.4, signal))) return;
    steps[7 - n].classList.add('is-done');
  }

  mark(0, 'is-current');
  tower.setSelected(null);
  tower.flash(7, 'success');
  status.textContent = '✔ Transmisión exitosa: los datos llegaron a la aplicación destino.';
  bus.emit('transmission:done');
  startBtn.disabled = false;
  stopBtn.disabled = true;
  running = null;
}
