/**
 * Panel lateral de contenido (en móvil se convierte en hoja inferior).
 * Cada sección llama a setPanel() con su HTML; el panel se puede contraer.
 */
const panel = document.getElementById('panel');
const body = document.getElementById('panel-body');
const toggle = document.getElementById('panel-toggle');

toggle.addEventListener('click', () => setCollapsed(!panel.classList.contains('is-collapsed')));

export function setCollapsed(collapsed) {
  panel.classList.toggle('is-collapsed', collapsed);
  toggle.setAttribute('aria-expanded', String(!collapsed));
}

/**
 * Reemplaza el contenido del panel.
 * @param {string|Node} content
 * @param {{wide?: boolean, accent?: string}} options
 * @returns {HTMLElement} el contenedor, para enlazar eventos.
 */
export function setPanel(content, { wide = false, accent = '#0090ff' } = {}) {
  panel.classList.toggle('is-wide', wide);
  panel.style.setProperty('--accent', accent);
  body.replaceChildren();
  if (typeof content === 'string') body.innerHTML = content;
  else body.append(content);
  body.scrollTop = 0;
  setCollapsed(false);
  // Reinicia la animación de entrada.
  body.classList.remove('is-entering');
  void body.offsetWidth;
  body.classList.add('is-entering');
  return body;
}

/** Escapa texto para insertarlo en HTML de forma segura. */
export const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
