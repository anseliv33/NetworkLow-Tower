/**
 * Navegación: menú superior (secciones) y riel de pisos (capas 7 → 1).
 * Los enlaces son anclas con hash (#/...), así funcionan los botones Atrás/Adelante del navegador.
 */
import { bus } from '../core/eventBus.js';
import { LAYERS } from '../data/layers.js';

const SECTIONS = [
  { route: 'home', href: '#/', label: 'Inicio' },
  { route: 'transmision', href: '#/transmision', label: 'Transmisión' },
  { route: 'galeria', href: '#/galeria', label: 'Galería' },
  { route: 'creditos', href: '#/creditos', label: 'Créditos' },
];

export function initNav() {
  const top = document.getElementById('topnav');
  top.innerHTML = SECTIONS.map(
    (s) => `<a class="topnav__link" href="${s.href}" data-route="${s.route}">${s.label}</a>`,
  ).join('');

  const rail = document.getElementById('floor-rail');
  rail.innerHTML =
    `<span class="floor-rail__title">Capas</span>` +
    LAYERS.map(
      (l) => `
      <a class="floor-rail__item" href="#/capa/${l.number}" data-layer="${l.number}" style="--layer-color:${l.color}"
         title="Capa ${l.number}: ${l.name}">
        <span class="floor-rail__num">${l.number}</span>
        <span class="floor-rail__name">${l.name}</span>
      </a>`,
    ).join('');

  bus.on('route:change', ({ name, layer }) => {
    for (const a of top.querySelectorAll('.topnav__link')) {
      const active = a.dataset.route === name;
      a.classList.toggle('is-active', active);
      if (active) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
    for (const a of rail.querySelectorAll('.floor-rail__item')) {
      const active = name === 'layer' && Number(a.dataset.layer) === layer;
      a.classList.toggle('is-active', active);
      if (active) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
  });
}
