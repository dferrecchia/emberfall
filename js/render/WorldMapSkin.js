/** DOM decoration for the existing map. No new controls or campaign logic. */
const ATLAS_W = 1536;
const ATLAS_H = 1024;

export function atlasPlacement([x, y, w, h]) {
  return {
    size: `${ATLAS_W / w * 100}% ${ATLAS_H / h * 100}%`,
    position: `${x / (ATLAS_W - w) * 100}% ${y / (ATLAS_H - h) * 100}%`,
  };
}

// Original atlas panel (20,648,730,330). Nine slices prevent stretched corners.
// The top/bottom middle uses a plain piece of rail; the original center jewel is separate.
const SLICES = [
  [20,648,95,72], [122,648,170,72], [655,648,95,72],
  [20,720,95,186], [125,720,480,186], [655,720,95,186],
  [20,906,95,72], [122,906,170,72], [655,906,95,72],
];

function art(doc, rect, cls) {
  const el = doc.createElement('span');
  el.className = cls;
  const p = atlasPlacement(rect);
  el.style.backgroundSize = p.size;
  el.style.backgroundPosition = p.position;
  el.setAttribute('aria-hidden', 'true');
  return el;
}

function buttonArt(button, rect, hover) {
  if (!button) return;
  const base = atlasPlacement(rect);
  const over = atlasPlacement(hover || rect);
  button.style.setProperty('--wm-button-size', base.size);
  button.style.setProperty('--wm-button-pos', base.position);
  button.style.setProperty('--wm-button-hover-size', over.size);
  button.style.setProperty('--wm-button-hover-pos', over.position);
  button.classList.add('wm-art-button');
}

export function mountMapSkin(root, ui) {
  if (!root || !ui) return;
  const panel = root.querySelector('.wm-panel');
  const heading = root.querySelector('.wm-heading');
  if (!panel || !heading || panel.querySelector('.wm-panel-atlas')) return;
  const doc = root.ownerDocument;
  root.classList.add('wm-living-map');
  const frame = doc.createElement('span');
  frame.className = 'wm-panel-atlas'; frame.setAttribute('aria-hidden', 'true');
  for (const rect of SLICES) frame.append(art(doc, rect, 'wm-panel-slice'));
  frame.append(art(doc, [350,648,74,67], 'wm-panel-gem wm-gem-top'));
  frame.append(art(doc, [350,911,74,67], 'wm-panel-gem wm-gem-bottom'));
  panel.prepend(frame);
  const seeds = doc.createElement('div');
  seeds.className = 'wm-seeds'; seeds.setAttribute('aria-hidden','true');
  heading.append(seeds);
  buttonArt(ui.back, [774,730,749,182]);
  buttonArt(ui.play, [18,72,730,178], [786,72,732,180]);
  buttonArt(ui.memory, [18,72,730,178], [786,72,732,180]);
}

export function syncMapSkin(root, ui, progress, node) {
  if (!root || !ui || !progress || !node) return;
  const panel = root.querySelector('.wm-panel');
  if (panel) panel.dataset.status = node.status;
  const seeds = root.querySelector('.wm-seeds');
  if (seeds) {
    const total = Math.max(0, Math.min(20, progress.totalCount || 0));
    if (seeds.children.length !== total) {
      seeds.replaceChildren();
      for (let i = 0; i < total; i++) {
        const seed = root.ownerDocument.createElement('span');
        seed.className = 'wm-seed'; seeds.append(seed);
      }
    }
    // Display authoritative completion of each node (not assumed contiguous).
    [...seeds.children].forEach((seed, i) => {
      const current = progress.nodes?.[i];
      seed.dataset.state = current?.status || 'planned';
    });
  }
  for (const button of ui.nodes?.querySelectorAll('.wm-node') || []) {
    const mapNode = progress.nodes?.find(n => n.id === button.dataset.nodeId);
    if (!mapNode) continue;
    button.dataset.status = mapNode.status;
    button.setAttribute('aria-pressed', String(mapNode.id === node.id));
  }
}
