/** Créditos (#/creditos): equipo, herramientas y licencias de modelos externos. */
import { MODELS } from '../data/assetManifest.js';
import { PROJECT, TEAM, TOOLS } from '../data/credits.js';
import { esc, setPanel } from './panel.js';

export function renderCredits({ assets }) {
  // Solo los modelos externos que ya están en el sitio (con su .glb), no los huecos reservados.
  const external = MODELS.filter((m) => m.category === 'Externo' && !assets.get(m.id)?.isPlaceholder);
  setPanel(`
    <p class="eyebrow">${esc(PROJECT.course)}</p>
    <h2 class="panel__title">Créditos</h2>
    <p><strong>${esc(PROJECT.title)}</strong><br />
       ${esc(PROJECT.university)} · ${esc(PROJECT.faculty)}<br />
       Profesor: ${esc(PROJECT.professor)} · ${esc(PROJECT.semester)}</p>

    <h3 class="panel__subtitle">Equipo (Grupo 5)</h3>
    <ul class="team">
      ${TEAM.map((m) => `<li><strong>${esc(m.name)}</strong><span>${m.roles.map(esc).join(' · ')}</span></li>`).join('')}
    </ul>

    <h3 class="panel__subtitle">Herramientas</h3>
    <ul class="bullets">${TOOLS.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>

    ${
      external.length
        ? `
    <h3 class="panel__subtitle">Modelos externos y licencias</h3>
    <table class="table">
      <thead><tr><th>Modelo</th><th>Autor / fuente</th><th>Licencia</th></tr></thead>
      <tbody>
        ${external
          .map((m) => `<tr><td>${esc(m.name)}</td><td>${esc(m.author)}</td><td>${esc(m.license ?? '—')}</td></tr>`)
          .join('')}
      </tbody>
    </table>
  `
        : ''
    }
  `);
}
