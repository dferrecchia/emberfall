export function requiredFlameIds(level) {
  const ids = [];
  const seen = new Set();
  for (const flame of level?.flames || []) {
    if (!flame?.id || seen.has(flame.id)) continue;
    seen.add(flame.id);
    ids.push(flame.id);
  }
  return ids;
}

export function createProgression(level) {
  const ids = requiredFlameIds(level);
  const byId = new Map((level.flames || []).map((flame) => [flame.id, flame]));
  return {
    flames: ids.map((id) => ({ ...byId.get(id), lit: false })),
    checkpoint: { x: level.spawn.x, y: level.spawn.y },
    checkpointFlameId: null,
    portalOpen: false,
    litCount: 0,
    requiredCount: ids.length,
  };
}

export function lightFlame(progress, flameId, safePos) {
  const flame = progress.flames.find((f) => f.id === flameId);
  if (!flame || flame.lit) return false;
  flame.lit = true;
  progress.litCount = progress.flames.filter((f) => f.lit).length;
  progress.portalOpen = progress.requiredCount > 0 && progress.litCount >= progress.requiredCount;
  if (safePos && Number.isFinite(safePos.x) && Number.isFinite(safePos.y)) {
    progress.checkpoint = { x: safePos.x, y: safePos.y };
    progress.checkpointFlameId = flameId;
  }
  return true;
}

export function allFlamesLit(progress) {
  return progress.requiredCount > 0 && progress.flames.every((f) => f.lit);
}

export function remainingFlames(progress) {
  return Math.max(0, (progress?.requiredCount ?? progress?.flames?.length ?? 0) - (progress?.litCount ?? 0));
}

export function resetProgression(level) {
  return createProgression(level);
}
