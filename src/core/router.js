/**
 * Enrutador por hash (#/...).
 *
 * El sitio es de una sola página: la escena 3D se carga una vez y cada "sección"
 * es una ruta del hash. Al cambiar el hash, el navegador dispara `hashchange`,
 * se interpreta la ruta y se emite `route:change` en el bus.
 *
 * Rutas:
 *   #/             → inicio (vista exterior)
 *   #/capa/1..7    → una capa del Modelo OSI
 *   #/transmision  → transmisión completa de extremo a extremo
 *   #/galeria      → galería de modelos
 *   #/creditos     → créditos
 */
import { bus } from './eventBus.js';

export function parseRoute(hash) {
  const path = hash.replace(/^#\/?/, '').replace(/\/$/, '');
  const parts = path.split('/').filter(Boolean);

  if (parts.length === 0) return { name: 'home' };
  if (parts[0] === 'capa') {
    const layer = Number(parts[1]);
    if (Number.isInteger(layer) && layer >= 1 && layer <= 7) return { name: 'layer', layer };
  }
  if (['transmision', 'galeria', 'creditos'].includes(parts[0])) return { name: parts[0] };
  return { name: 'notfound' };
}

export function navigate(hash) {
  if (location.hash === hash) handle();
  else location.hash = hash;
}

let current = null;
function handle() {
  const route = parseRoute(location.hash);
  if (route.name === 'notfound') {
    location.replace('#/');
    return;
  }
  const previous = current;
  current = route;
  bus.emit('route:change', { ...route, previous });
}

export function currentRoute() {
  return current;
}

export function startRouter() {
  window.addEventListener('hashchange', handle);
  handle();
}
