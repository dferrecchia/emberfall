const STORAGE_KEY = 'emberfall.campaign';
export const CAMPAIGN_SCHEMA_VERSION = 1;

function canUseStorage() {
  try {
    return typeof localStorage !== 'undefined' && localStorage != null;
  } catch {
    return false;
  }
}

function uniqueIds(list, allowed) {
  const seen = new Set();
  const out = [];
  for (const value of Array.isArray(list) ? list : []) {
    if (typeof value !== 'string') continue;
    const id = value.trim();
    if (!id || seen.has(id)) continue;
    if (allowed && !allowed.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

function asIdSet(list) {
  if (!list) return null;
  return list instanceof Set ? list : new Set(list);
}

export function createDefaultCampaign({ selectedSchemeId = 'forest-01' } = {}) {
  return {
    schemaVersion: CAMPAIGN_SCHEMA_VERSION,
    completedSchemeIds: [],
    unlockedMemoryIds: [],
    viewedMemoryIds: [],
    selectedSchemeId,
  };
}

export function normalizeCampaign(input = {}, fallback = createDefaultCampaign(), known = {}) {
  const knownSchemes = asIdSet(known.schemeIds);
  const knownMemories = asIdSet(known.memoryIds);
  const selected = typeof input.selectedSchemeId === 'string' && input.selectedSchemeId.trim()
    ? input.selectedSchemeId.trim()
    : fallback.selectedSchemeId;
  const selectedSchemeId = !knownSchemes || knownSchemes.has(selected)
    ? selected
    : fallback.selectedSchemeId;
  return {
    schemaVersion: CAMPAIGN_SCHEMA_VERSION,
    completedSchemeIds: uniqueIds(input.completedSchemeIds ?? fallback.completedSchemeIds, knownSchemes),
    unlockedMemoryIds: uniqueIds(input.unlockedMemoryIds ?? fallback.unlockedMemoryIds, knownMemories),
    viewedMemoryIds: uniqueIds(input.viewedMemoryIds ?? fallback.viewedMemoryIds, knownMemories),
    selectedSchemeId,
  };
}

export function loadCampaign(known = {}) {
  const defaults = createDefaultCampaign();
  if (!canUseStorage()) return { campaign: defaults, writable: false, future: false };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { campaign: defaults, writable: true, future: false };
    const parsed = JSON.parse(raw);
    const version = Number(parsed?.schemaVersion);
    if (Number.isFinite(version) && version > CAMPAIGN_SCHEMA_VERSION) {
      return {
        campaign: normalizeCampaign(parsed, defaults, known),
        writable: false,
        future: true,
      };
    }
    return {
      campaign: normalizeCampaign(parsed, defaults, known),
      writable: true,
      future: false,
    };
  } catch {
    return { campaign: defaults, writable: true, future: false };
  }
}

export function saveCampaign(campaign, { writable = true, known = {} } = {}) {
  if (!writable || !canUseStorage()) return false;
  try {
    const existingRaw = localStorage.getItem(STORAGE_KEY);
    if (existingRaw) {
      try {
        const existing = JSON.parse(existingRaw);
        const version = Number(existing?.schemaVersion);
        if (Number.isFinite(version) && version > CAMPAIGN_SCHEMA_VERSION) return false;
      } catch {
        /* sovrascrive solo un salvataggio illeggibile della versione corrente */
      }
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeCampaign(campaign, createDefaultCampaign(), known)));
    return true;
  } catch {
    return false;
  }
}

export function completeSchemeInCampaign(campaign, schemeId, memoryId, known = {}) {
  const next = normalizeCampaign(campaign, createDefaultCampaign(), known);
  if (schemeId && !next.completedSchemeIds.includes(schemeId)) {
    next.completedSchemeIds = [...next.completedSchemeIds, schemeId];
  }
  if (memoryId && !next.unlockedMemoryIds.includes(memoryId)) {
    next.unlockedMemoryIds = [...next.unlockedMemoryIds, memoryId];
  }
  if (schemeId) next.selectedSchemeId = schemeId;
  return normalizeCampaign(next, next, known);
}

export function markMemoryViewed(campaign, memoryId, known = {}) {
  const next = normalizeCampaign(campaign, createDefaultCampaign(), known);
  if (memoryId && next.unlockedMemoryIds.includes(memoryId) && !next.viewedMemoryIds.includes(memoryId)) {
    next.viewedMemoryIds = [...next.viewedMemoryIds, memoryId];
  }
  return normalizeCampaign(next, next, known);
}

export function selectSchemeInCampaign(campaign, schemeId, known = {}) {
  const next = normalizeCampaign(campaign, createDefaultCampaign(), known);
  if (schemeId) next.selectedSchemeId = schemeId;
  return normalizeCampaign(next, next, known);
}

export function campaignKnowsMemory(campaign, memoryId) {
  return Boolean(memoryId && campaign?.unlockedMemoryIds?.includes(memoryId));
}

export function campaignHasViewedMemory(campaign, memoryId) {
  return Boolean(memoryId && campaign?.viewedMemoryIds?.includes(memoryId));
}

export function resetCampaignData({ selectedSchemeId = 'forest-01' } = {}) {
  return createDefaultCampaign({ selectedSchemeId });
}
