/**
 * Sección de una capa (#/capa/N).
 *
 * Muestra la explicación técnica y dos botones de escenario. Los botones NO
 * contienen la lógica del escenario: solo emiten `scenario:run` en el bus.
 * La respuesta visual por defecto está en src/interaction/scenarios.js y el
 * audio/animaciones del equipo se suscriben al mismo evento.
 */
import { bus } from '../core/eventBus.js';
import { getLayer } from '../data/layers.js';
import { esc, setPanel } from './panel.js';

export function renderLayer(number) {
  const l = getLayer(number);
  const prev = number < 7 ? number + 1 : null;
  const next = number > 1 ? number - 1 : null;

  const body = setPanel(
    `
    <p class="eyebrow">Piso ${l.number} · Capa ${l.number}</p>
    <h2 class="panel__title">Capa de ${esc(l.name)}</h2>
    <p>${esc(l.summary)}</p>

    <dl class="facts">
      <div><dt>Unidad de datos (PDU)</dt><dd>${esc(l.pdu)}</dd></div>
      <div><dt>Encabezado en la cápsula</dt><dd><code>${esc(l.header)}</code></dd></div>
      <div><dt>Dispositivos en el piso</dt><dd>${l.devices.map(esc).join(', ')}</dd></div>
      <div><dt>Protocolos / medios</dt><dd>${l.protocols.map(esc).join(', ')}</dd></div>
    </dl>
    ${l.note ? `<p class="note">${esc(l.note)}</p>` : ''}

    <h3 class="panel__subtitle">Escenarios de simulación</h3>
    <div class="scenarios">
      ${scenarioCard(l, 'success')}
      ${scenarioCard(l, 'fail')}
    </div>
    <div class="result" id="scenario-result" hidden></div>

    <nav class="pager" aria-label="Capas adyacentes">
      ${prev ? `<a class="btn btn--ghost" href="#/capa/${prev}">↑ Capa ${prev}</a>` : '<span></span>'}
      ${next ? `<a class="btn btn--ghost" href="#/capa/${next}">Capa ${next} ↓</a>` : '<span></span>'}
    </nav>
  `,
    { accent: l.color },
  );

  for (const btn of body.querySelectorAll('[data-scenario]')) {
    btn.addEventListener('click', () => bus.emit('scenario:run', { layer: l.number, type: btn.dataset.scenario }));
  }
}

function scenarioCard(l, type) {
  const s = l.scenarios[type];
  const ok = type === 'success';
  return `
    <article class="scenario scenario--${ok ? 'ok' : 'fail'}">
      <header>
        <span class="scenario__tag">${ok ? 'Escenario correcto' : 'Escenario fallido'}</span>
        <h4>${esc(s.title)}</h4>
      </header>
      <p>${esc(s.description)}</p>
      <button class="btn ${ok ? 'btn--ok' : 'btn--fail'}" type="button" data-scenario="${type}">
        ${ok ? '▶ Simular éxito' : '▶ Simular fallo'}
      </button>
    </article>`;
}

/** Muestra el resultado de un escenario en el panel (si la capa sigue abierta). */
export function showScenarioResult(layerNumber, type) {
  const box = document.getElementById('scenario-result');
  const l = getLayer(layerNumber);
  if (!box || !l) return;
  const s = l.scenarios[type];
  box.hidden = false;
  box.className = `result result--${type === 'success' ? 'ok' : 'fail'}`;
  box.innerHTML = `
    <strong>${type === 'success' ? '✔ Transmisión exitosa' : '✖ Fallo detectado'} — ${esc(s.title)}</strong>
    <p>${esc(s.explanation)}</p>`;
  box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
