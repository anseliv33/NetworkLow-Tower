/**
 * Galería de modelos (#/galeria).
 * Se genera a partir del manifiesto, así cada modelo nuevo aparece aquí automáticamente.
 * El indicador muestra si se está usando el GLB real o el placeholder.
 */
import { esc, setPanel } from './panel.js';

const CATEGORY_ORDER = ['Escenario', 'Piso', 'Dispositivo', 'Personaje', 'Externo'];

export function renderGallery({ assets, cameraRig }) {
  // Los placeholders que un piso completo ya reemplaza no se listan.
  const list = [...assets.values()].filter((a) => !a.superseded).sort(
    (a, b) => CATEGORY_ORDER.indexOf(a.entry.category) - CATEGORY_ORDER.indexOf(b.entry.category),
  );
  const real = list.filter((a) => !a.isPlaceholder).length;

  const body = setPanel(
    `
    <p class="eyebrow">Recursos 3D</p>
    <h2 class="panel__title">Galería de modelos</h2>
    <p>Modelos utilizados en la torre. Pulsa <em>Ver</em> para encuadrarlo en la escena.
       <span class="muted">(${real}/${list.length} modelos finales integrados)</span></p>
    <ul class="gallery">
      ${list
        .map(
          ({ entry, isPlaceholder, animations }) => `
        <li class="gallery__item">
          <div class="gallery__head">
            <span class="badge badge--${entry.category.toLowerCase()}">${esc(entry.category)}</span>
            <span class="status ${isPlaceholder ? 'status--pending' : 'status--ready'}">
              ${isPlaceholder ? 'Placeholder' : 'GLB'}
            </span>
          </div>
          <h4>${esc(entry.name)}</h4>
          <p class="muted">${esc(entry.author ?? '')}${entry.floor ? ` · Piso ${entry.floor}` : ''}${
            animations.length ? ` · ${animations.length} animación(es)` : ''
          }</p>
          <code class="gallery__file">${esc(fileLabel(entry, isPlaceholder, assets))}</code>
          <button class="btn btn--small" type="button" data-view="${entry.id}">Ver</button>
        </li>`,
        )
        .join('')}
    </ul>
  `,
    { wide: true },
  );

  body.addEventListener('click', (e) => {
    const id = e.target.closest('[data-view]')?.dataset.view;
    if (!id) return;
    const asset = assets.get(id);
    if (id === 'torre') cameraRig.viewHome();
    else if (asset.linked) cameraRig.viewPart(asset.parts);
    else cameraRig.viewObject(asset.object);
  });
}

/** Archivo de donde sale el modelo; para un dispositivo dentro de un piso, el piso y el objeto. */
function fileLabel(entry, isPlaceholder, assets) {
  if (!entry.partOf) return `models/${entry.file}`;
  const host = `models/${assets.get(entry.partOf).entry.file}`;
  return isPlaceholder ? host : `${host} › ${entry.nodes[0]}${entry.nodes.length > 1 ? ` (+${entry.nodes.length - 1})` : ''}`;
}
