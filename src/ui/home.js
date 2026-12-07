/** Sección de inicio (#/): presentación y menú principal. */
import { LAYERS } from '../data/layers.js';
import { setPanel } from './panel.js';

export function renderHome() {
  setPanel(`
    <p class="eyebrow">Modelo OSI · 7 capas</p>
    <h2 class="panel__title">Bienvenido a NetworkLow Tower</h2>
    <p>
      Cada piso de esta torre es una capa del Modelo OSI: la <strong>Capa 7 (Aplicación)</strong> está arriba
      y la <strong>Capa 1 (Física)</strong> en la planta baja. La <strong>cápsula de datos</strong> viaja por la
      columna central: al bajar se <em>encapsula</em> y al subir se <em>desencapsula</em>.
    </p>
    <h3 class="panel__subtitle">Elige un piso</h3>
    <ol class="layer-list">
      ${LAYERS.map(
        (l) => `
        <li><a href="#/capa/${l.number}" style="--layer-color:${l.color}">
          <span class="layer-list__num">${l.number}</span>
          <span><strong>${l.name}</strong><small>${l.pdu} · ${l.protocols[0]}</small></span>
        </a></li>`,
      ).join('')}
    </ol>
    <div class="panel__actions">
      <a class="btn btn--primary" href="#/transmision">Ver transmisión completa</a>
      <a class="btn" href="#/galeria">Galería de modelos</a>
    </div>
  `);
}
