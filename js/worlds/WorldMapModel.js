/**
 * Pure world-map model: manifest validation, contain-fit coordinates,
 * planned vs registered node states, and launch authorization.
 * Planned IDs never become playable from this module alone.
 */

export const MAP_SCHEMA_VERSION = 1;
export const MAP_SCHEMES_PER_WORLD = 10;
export const MAP_NODE_COUNT = MAP_SCHEMES_PER_WORLD;
export const MAP_CAMPAIGN_WORLD_COUNT = 4;
export const NODE_HIT_MIN = 44;

const FRAME_KEYS = ['locked', 'available', 'completed', 'boss'];

function asNumber(value, fallback = NaN) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function inUnit(value) {
  const n = asNumber(value);
  return Number.isFinite(n) && n >= 0 && n <= 1;
}

function nearlyEqual(a, b, eps = 0.002) {
  return Math.abs(asNumber(a) - asNumber(b)) <= eps;
}

export function containFit(viewW, viewH, imgW, imgH) {
  const vw = Math.max(1, asNumber(viewW, 1));
  const vh = Math.max(1, asNumber(viewH, 1));
  const iw = Math.max(1, asNumber(imgW, 1));
  const ih = Math.max(1, asNumber(imgH, 1));
  const scale = Math.min(vw / iw, vh / ih);
  const width = iw * scale;
  const height = ih * scale;
  return {
    left: (vw - width) / 2,
    top: (vh - height) / 2,
    width,
    height,
    scale,
  };
}

export function imageToScreen(u, v, rect) {
  return {
    x: rect.left + asNumber(u, 0) * rect.width,
    y: rect.top + asNumber(v, 0) * rect.height,
  };
}

export function nodeHitSize(rect, visualSize = 64) {
  const scaled = visualSize * (rect?.scale || 1) * (rect?.width ? 960 / Math.max(rect.width, 1) : 1);
  const logical = Math.max(NODE_HIT_MIN, visualSize, scaled * 0 + visualSize);
  return Math.max(NODE_HIT_MIN, logical);
}

function rectInBounds(rect, atlasW, atlasH) {
  if (!Array.isArray(rect) || rect.length < 4) return false;
  const [x, y, w, h] = rect.map((n) => asNumber(n));
  if (![x, y, w, h].every(Number.isFinite)) return false;
  if (w <= 0 || h <= 0) return false;
  return x >= 0 && y >= 0 && x + w <= atlasW + 0.01 && y + h <= atlasH + 0.01;
}

function pivotInFrame(pivot, rect) {
  if (!Array.isArray(pivot) || pivot.length < 2 || !Array.isArray(rect)) return false;
  const [px, py] = pivot.map((n) => asNumber(n));
  const w = asNumber(rect[2]);
  const h = asNumber(rect[3]);
  return Number.isFinite(px) && Number.isFinite(py) && px >= 0 && py >= 0 && px <= w && py <= h;
}

function expectedNodeCountFrom(options = {}, manifest = {}) {
  const fromOptions = Number(options.expectedNodeCount);
  if (Number.isFinite(fromOptions) && fromOptions > 0) return fromOptions;
  const fromManifest = Number(manifest.plannedSchemeCount);
  if (Number.isFinite(fromManifest) && fromManifest > 0) return fromManifest;
  return MAP_SCHEMES_PER_WORLD;
}

function hasPrerequisiteCycle(nodes) {
  const byId = new Map(nodes.filter((node) => node?.id).map((node) => [node.id, node]));
  const visiting = new Set();
  const visited = new Set();
  const walk = (id) => {
    if (visiting.has(id)) return true;
    if (visited.has(id) || !byId.has(id)) return false;
    visiting.add(id);
    const prereq = Array.isArray(byId.get(id)?.prerequisites) ? byId.get(id).prerequisites : [];
    for (const req of prereq) {
      if (walk(req)) return true;
    }
    visiting.delete(id);
    visited.add(id);
    return false;
  };
  return nodes.some((node) => node?.id && walk(node.id));
}

export function validateMapManifest(manifest, options = {}) {
  const errors = [];
  if (!manifest || typeof manifest !== 'object') {
    return { ok: false, errors: ['manifest mancante'] };
  }
  if (Number(manifest.schemaVersion) !== MAP_SCHEMA_VERSION) {
    errors.push('schemaVersion non supportata');
  }
  if (!manifest.worldId || typeof manifest.worldId !== 'string') errors.push('worldId mancante');
  if (options.worldId && manifest.worldId !== options.worldId) {
    errors.push('worldId non corrisponde al pack');
  }
  const expectedNodeCount = expectedNodeCountFrom(options, manifest);
  if (manifest.plannedSchemeCount != null && Number(manifest.plannedSchemeCount) !== expectedNodeCount) {
    errors.push('plannedSchemeCount non corrisponde al contratto');
  }
  const worldNumber = Number(manifest.worldNumber ?? options.worldNumber);
  if (!Number.isFinite(worldNumber) || worldNumber < 1) errors.push('worldNumber mancante');
  if (options.worldNumber != null && Number(options.worldNumber) !== worldNumber) {
    errors.push('worldNumber non corrisponde al pack');
  }
  if (manifest.campaignWorldCount != null && Number(manifest.campaignWorldCount) !== MAP_CAMPAIGN_WORLD_COUNT) {
    errors.push('campaignWorldCount non valido');
  }
  const bg = manifest.background || {};
  if (!bg.file || asNumber(bg.width) <= 0 || asNumber(bg.height) <= 0) {
    errors.push('background non valido');
  }
  if (bg.file && (String(bg.file).includes('..') || String(bg.file).includes('/') || String(bg.file).includes('\\'))) {
    errors.push('background path non valido');
  }
  const atlas = manifest.nodeAtlas || {};
  const atlasW = asNumber(atlas.width);
  const atlasH = asNumber(atlas.height);
  if (!atlas.file || atlasW <= 0 || atlasH <= 0) errors.push('atlas non valido');
  if (atlas.file && (String(atlas.file).includes('..') || String(atlas.file).includes('/') || String(atlas.file).includes('\\'))) {
    errors.push('atlas path non valido');
  }
  for (const key of FRAME_KEYS) {
    const frame = atlas.frames?.[key];
    if (!frame) {
      errors.push(`frame ${key} mancante`);
      continue;
    }
    if (!rectInBounds(frame.rect, atlasW, atlasH)) errors.push(`rect ${key} fuori atlas`);
    if (!pivotInFrame(frame.pivot, frame.rect)) errors.push(`pivot ${key} non valido`);
  }

  const nodes = Array.isArray(manifest.nodes) ? manifest.nodes : [];
  if (nodes.length !== expectedNodeCount) errors.push(`servono ${expectedNodeCount} nodi`);
  const ids = new Set();
  let bossCount = 0;
  nodes.forEach((node, index) => {
    if (!node?.id || typeof node.id !== 'string') {
      errors.push(`nodo ${index} senza id`);
      return;
    }
    if (ids.has(node.id)) errors.push(`id duplicato ${node.id}`);
    ids.add(node.id);
    if (!inUnit(node.x) || !inUnit(node.y)) errors.push(`coordinate fuori 0..1 per ${node.id}`);
    const expectedId = `${manifest.worldId || 'forest'}-${String(index + 1).padStart(2, '0')}`;
    if (node.id !== expectedId) errors.push(`ordine nodi inatteso: ${node.id}`);
    const expectedNumber = `${worldNumber}-${index + 1}`;
    if (node.number !== expectedNumber) errors.push(`numero inatteso per ${node.id}`);
    const isLast = index === nodes.length - 1;
    if (node.boss) bossCount += 1;
    if (isLast && !node.boss) errors.push('il nodo finale deve essere il boss');
    if (!isLast && node.boss) errors.push(`boss fuori posizione: ${node.id}`);
    const prereq = Array.isArray(node.prerequisites) ? node.prerequisites : [];
    if (index === 0) {
      if (prereq.length) errors.push(`prerequisiti inattesi per ${node.id}`);
    } else {
      const previousId = nodes[index - 1]?.id;
      if (prereq.length !== 1 || prereq[0] !== previousId) {
        errors.push(`prerequisito precedente mancante per ${node.id}`);
      }
    }
    for (const req of prereq) {
      if (!ids.has(req) && !nodes.some((item) => item.id === req)) {
        errors.push(`prerequisito sconosciuto ${req} per ${node.id}`);
      }
      const reqIndex = nodes.findIndex((item) => item.id === req);
      if (reqIndex < 0 || reqIndex >= index) errors.push(`prerequisito non precedente ${req} per ${node.id}`);
    }
  });
  if (bossCount !== 1) errors.push('serve un solo boss');
  if (hasPrerequisiteCycle(nodes)) errors.push('ciclo nei prerequisiti');

  const routes = Array.isArray(manifest.routes) ? manifest.routes : [];
  const expectedRoutes = Math.max(0, expectedNodeCount - 1);
  if (routes.length !== expectedRoutes) errors.push(`servono ${expectedRoutes} route`);
  routes.forEach((route, index) => {
    const from = nodes.find((node) => node.id === route?.from);
    const to = nodes.find((node) => node.id === route?.to);
    if (!from || !to) {
      errors.push(`route ${index} con endpoint sconosciuto`);
      return;
    }
    if (nodes[index]?.id !== from.id || nodes[index + 1]?.id !== to.id) {
      errors.push(`route ${index} non segue l'ordine narrativo`);
    }
    const points = Array.isArray(route.points) ? route.points : [];
    if (points.length < 2) {
      errors.push(`route ${route.from}→${route.to} senza punti`);
      return;
    }
    for (const point of points) {
      if (!Array.isArray(point) || !inUnit(point[0]) || !inUnit(point[1])) {
        errors.push(`punto route fuori 0..1 (${route.from})`);
      }
    }
    const first = points[0];
    const last = points[points.length - 1];
    if (!nearlyEqual(first[0], from.x) || !nearlyEqual(first[1], from.y)) {
      errors.push(`endpoint iniziale non allineato a ${from.id}`);
    }
    if (!nearlyEqual(last[0], to.x) || !nearlyEqual(last[1], to.y)) {
      errors.push(`endpoint finale non allineato a ${to.id}`);
    }
  });

  return { ok: errors.length === 0, errors };
}

export function registeredIdSet(registeredSchemes = []) {
  const ids = new Set();
  for (const item of registeredSchemes) {
    if (typeof item === 'string' && item) ids.add(item);
    else if (item?.schemeId) ids.add(item.schemeId);
    else if (item?.id) ids.add(item.id);
  }
  return ids;
}

export function completedIdSet(completedSchemeIds = []) {
  return completedSchemeIds instanceof Set
    ? completedSchemeIds
    : new Set(Array.isArray(completedSchemeIds) ? completedSchemeIds : []);
}

export function prerequisitesSatisfied(node, { registeredIds, completedIds }) {
  const prereq = Array.isArray(node?.prerequisites) ? node.prerequisites : [];
  return prereq.every((id) => registeredIds.has(id) && completedIds.has(id));
}

/**
 * Unregistered IDs always win over campaign flags: never available, never launchable.
 */
export function resolveNodeStatus(node, context = {}) {
  const registeredIds = registeredIdSet(context.registeredSchemes || context.registeredIds);
  const completedIds = completedIdSet(context.completedSchemeIds || context.completedIds);
  if (!node?.id || !registeredIds.has(node.id)) return 'planned';
  if (completedIds.has(node.id)) return 'completed';
  if (!prerequisitesSatisfied(node, { registeredIds, completedIds })) return 'locked';
  return 'available';
}

export function canLaunchScheme(schemeId, context = {}) {
  const nodes = Array.isArray(context.plannedNodes) ? context.plannedNodes : [];
  const node = nodes.find((item) => item.id === schemeId) || { id: schemeId, prerequisites: [] };
  const status = resolveNodeStatus(node, context);
  return status === 'available' || status === 'completed';
}

export function medalFrameFor(node, status) {
  if (node?.boss) return 'boss';
  if (status === 'completed') return 'completed';
  if (status === 'available') return 'available';
  return 'locked';
}

export function statusLabel(status) {
  if (status === 'planned') return 'Non ancora disponibile';
  if (status === 'locked') return 'Completa lo schema precedente';
  if (status === 'completed') return 'Completato';
  if (status === 'available') return 'Disponibile';
  return 'Non ancora disponibile';
}

export function resolveRouteState(route, context = {}) {
  const nodes = Array.isArray(context.plannedNodes) ? context.plannedNodes : [];
  const from = nodes.find((node) => node.id === route?.from);
  const to = nodes.find((node) => node.id === route?.to);
  const fromStatus = resolveNodeStatus(from, context);
  const toStatus = resolveNodeStatus(to, context);
  const lit = fromStatus === 'completed' && (toStatus === 'available' || toStatus === 'completed');
  return { lit, fromStatus, toStatus };
}

export function reachableNodeId(context = {}) {
  const nodes = Array.isArray(context.plannedNodes) ? context.plannedNodes : [];
  let last = null;
  for (const node of nodes) {
    const status = resolveNodeStatus(node, context);
    if (status === 'available' || status === 'completed') last = node.id;
  }
  return last;
}

export function bestPlayableSchemeId(context = {}) {
  const nodes = Array.isArray(context.plannedNodes) ? context.plannedNodes : [];
  const registeredIds = registeredIdSet(context.registeredSchemes || context.registeredIds);
  const selected = context.selectedSchemeId;
  if (selected && canLaunchScheme(selected, context)) return selected;
  let lastCompleted = null;
  let firstAvailable = null;
  for (const node of nodes) {
    if (!registeredIds.has(node.id)) continue;
    const status = resolveNodeStatus(node, context);
    if (status === 'available' && !firstAvailable) firstAvailable = node.id;
    if (status === 'completed') lastCompleted = node.id;
  }
  return firstAvailable || lastCompleted || [...registeredIds][0] || null;
}

export function buildMapProgress(manifest, context = {}) {
  const plannedNodes = Array.isArray(manifest?.nodes) ? manifest.nodes : [];
  const registeredSchemes = context.registeredSchemes || [];
  const registeredIds = registeredIdSet(registeredSchemes);
  const completedIds = completedIdSet(context.completedSchemeIds);
  const runtimeById = new Map();
  for (const scheme of registeredSchemes) {
    if (scheme?.schemeId) runtimeById.set(scheme.schemeId, scheme);
    else if (scheme?.id) runtimeById.set(scheme.id, scheme);
  }
  const unlockedMemories = completedIdSet(context.unlockedMemoryIds);
  const viewedMemories = completedIdSet(context.viewedMemoryIds);
  const registeredMemories = completedIdSet(context.registeredMemoryIds);
  const shared = {
    plannedNodes,
    registeredSchemes,
    registeredIds,
    completedSchemeIds: completedIds,
  };

  const nodes = plannedNodes.map((node) => {
    const status = resolveNodeStatus(node, shared);
    const runtime = runtimeById.get(node.id) || null;
    const registered = registeredIds.has(node.id);
    const memoryId = node.memoryAfter || null;
    const memoryRegistered = Boolean(memoryId && registeredMemories.has(memoryId));
    const memoryUnlocked = Boolean(memoryRegistered && unlockedMemories.has(memoryId));
    const flames = registered
      ? (runtime?.flameCount ?? runtime?.flames?.length ?? runtime?.sanctuaries?.length ?? null)
      : null;
    return {
      id: node.id,
      number: node.number,
      title: registered && runtime?.title ? runtime.title : node.title,
      mapTitle: node.title,
      description: node.description || '',
      x: node.x,
      y: node.y,
      boss: Boolean(node.boss),
      status,
      registered,
      launchable: status === 'available' || status === 'completed',
      completed: status === 'completed',
      flames: registered && flames != null && Number.isFinite(Number(flames)) ? Number(flames) : null,
      difficulty: registered && runtime?.difficulty != null && Number.isFinite(Number(runtime.difficulty))
        ? Number(runtime.difficulty)
        : null,
      memoryId: memoryUnlocked ? memoryId : null,
      memoryViewed: Boolean(memoryUnlocked && viewedMemories.has(memoryId)),
      statusText: statusLabel(status),
      medal: medalFrameFor(node, status),
    };
  });

  const routes = (manifest?.routes || []).map((route) => ({
    ...route,
    ...resolveRouteState(route, shared),
  }));

  const completedCount = nodes.filter((node) => node.completed).length;
  return {
    worldId: manifest?.worldId || null,
    title: manifest?.title || '',
    nodes,
    routes,
    completedCount,
    totalCount: nodes.length,
    reachableId: reachableNodeId(shared),
    playableId: bestPlayableSchemeId({ ...shared, selectedSchemeId: context.selectedSchemeId }),
  };
}

export function inspectCopy(node, progressNode) {
  const status = progressNode?.status || 'planned';
  const title = progressNode?.title || node?.title || '';
  const description = progressNode?.description || node?.description || '';
  const lines = [description];
  if (status === 'planned') lines.push('Non ancora disponibile');
  else if (status === 'locked') lines.push('Completa lo schema precedente');
  else if (status === 'completed') lines.push('Completato');
  else lines.push('Disponibile');
  if (progressNode?.registered && Number.isFinite(progressNode.flames)) {
    lines.push(`${progressNode.flames} santuari`);
  }
  if (progressNode?.registered && Number.isFinite(progressNode.difficulty)) {
    lines.push(`Difficoltà ${progressNode.difficulty}`);
  }
  return {
    title,
    body: lines.filter(Boolean).join(' · '),
    action: status === 'completed' ? 'Rigioca' : 'Gioca',
    launchable: Boolean(progressNode?.launchable),
    memoryId: progressNode?.memoryId || null,
  };
}

export function mapAssetUrl(mapRoot, file) {
  if (!mapRoot || !file) return null;
  if (String(file).includes('..')) return null;
  return `${String(mapRoot).replace(/\/$/, '')}/${file}`;
}
