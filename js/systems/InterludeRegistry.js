import { worldInterludeManifestPath } from '../core/AssetPaths.js';

/**
 * Only interludes with real assets are registered.
 * Future memories are added in the phase that ships their backgrounds.
 */
export const REGISTERED_INTERLUDES = [
  {
    id: 'forest-memory-01',
    worldId: 'forest',
    afterScheme: 'forest-01',
    plannedNextScheme: 'forest-02',
    manifest: worldInterludeManifestPath('forest', 'forest-memory-01'),
  },
  {
    id: 'forest-memory-02',
    worldId: 'forest',
    afterScheme: 'forest-02',
    plannedNextScheme: 'forest-03',
    manifest: worldInterludeManifestPath('forest', 'forest-memory-02'),
  },
  {
    id: 'forest-memory-03',
    worldId: 'forest',
    afterScheme: 'forest-03',
    plannedNextScheme: 'forest-04',
    manifest: worldInterludeManifestPath('forest', 'forest-memory-03'),
  },
  {
    id: 'forest-memory-04',
    worldId: 'forest',
    afterScheme: 'forest-04',
    plannedNextScheme: 'forest-05',
    manifest: worldInterludeManifestPath('forest', 'forest-memory-04'),
  },
  {
    id: 'forest-memory-05',
    worldId: 'forest',
    afterScheme: 'forest-05',
    plannedNextScheme: 'forest-06',
    manifest: worldInterludeManifestPath('forest', 'forest-memory-05'),
  },
  {
    id: 'forest-memory-06',
    worldId: 'forest',
    afterScheme: 'forest-06',
    plannedNextScheme: 'forest-07',
    manifest: worldInterludeManifestPath('forest', 'forest-memory-06'),
  },
  {
    id: 'forest-memory-07',
    worldId: 'forest',
    afterScheme: 'forest-07',
    plannedNextScheme: 'forest-08',
    manifest: worldInterludeManifestPath('forest', 'forest-memory-07'),
  },
  {
    id: 'forest-memory-08',
    worldId: 'forest',
    afterScheme: 'forest-08',
    plannedNextScheme: 'forest-09',
    manifest: worldInterludeManifestPath('forest', 'forest-memory-08'),
  },
  {
    id: 'forest-memory-09',
    worldId: 'forest',
    afterScheme: 'forest-09',
    plannedNextScheme: 'forest-10',
    manifest: worldInterludeManifestPath('forest', 'forest-memory-09'),
  },
  {
    id: 'forest-epilogue',
    worldId: 'forest',
    afterScheme: 'forest-10',
    plannedNextScheme: null,
    manifest: worldInterludeManifestPath('forest', 'forest-epilogue'),
  },
];

export function createInterludeRegistry(entries = REGISTERED_INTERLUDES) {
  const byId = new Map();
  const byScheme = new Map();
  for (const entry of entries) {
    if (!entry?.id || !entry.afterScheme || !entry.manifest) continue;
    byId.set(entry.id, { ...entry });
    byScheme.set(entry.afterScheme, entry.id);
  }

  return {
    list() {
      return [...byId.values()];
    },
    ids() {
      return [...byId.keys()];
    },
    get(id) {
      return byId.get(id) || null;
    },
    afterScheme(schemeId) {
      const id = byScheme.get(schemeId);
      return id ? byId.get(id) : null;
    },
    async load(id, fetchJson) {
      const entry = byId.get(id);
      if (!entry) return null;
      const loader = fetchJson || defaultFetchJson;
      const data = await loader(entry.manifest);
      if (!data || data.id !== entry.id || !Array.isArray(data.scenes) || !data.scenes.length) {
        return null;
      }
      return data;
    },
  };
}

async function defaultFetchJson(src) {
  try {
    const res = await fetch(src);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export function shouldAutoplayMemory({ memory, unlocked, viewed, available }) {
  return Boolean(memory?.id && available && unlocked && !viewed);
}

export function canTriggerSchemeCompletion({ portalCrossed, litCount, requiredCount }) {
  return Boolean(portalCrossed) && Number(litCount) >= Number(requiredCount) && Number(requiredCount) > 0;
}
