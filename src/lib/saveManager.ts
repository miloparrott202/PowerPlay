const STORAGE_KEY_PREFIX = "powerplay_save_";
const SAVES_INDEX_KEY = "powerplay_saves_index";

export interface SaveMeta {
  slot: string;
  name: string;
  year: number;
  turn: number;
  timestamp: number;
}

export interface SaveData {
  meta: SaveMeta;
  state: Record<string, unknown>;
}

const STATE_KEYS_TO_SAVE: string[] = [
  "year", "turn", "budget", "gridDemand", "gridCapacity",
  "envScore", "publicOpinion", "demandMultiplier",
  "categoryLocks", "costPenalties", "purchasedTechIds",
  "turnSpentBudget", "turnCapacityAdded", "turnPRSpend",
  "turnMaintenanceSpend", "turnRDSpend", "turnWorkforceSpend",
  "turnReservesSpend", "turnEnvCleanupSpend", "turnGridExpansionSpend",
  "turnLobbyingSpend", "cumulativeRD", "emergencyReserves",
  "turnsSinceLastRD", "eventLog", "phase", "turnHistory",
  "pendingEvents", "currentTurnEvents", "gameOverReason",
];

export function extractSaveState(fullState: Record<string, unknown>): Record<string, unknown> {
  const save: Record<string, unknown> = {};
  for (const key of STATE_KEYS_TO_SAVE) {
    if (key in fullState) save[key] = fullState[key];
  }
  return save;
}

export function saveGame(
  slot: string,
  name: string,
  state: Record<string, unknown>
): SaveMeta {
  const saveState = extractSaveState(state);
  const meta: SaveMeta = {
    slot,
    name,
    year: (state.year as number) ?? 1950,
    turn: (state.turn as number) ?? 0,
    timestamp: Date.now(),
  };

  const data: SaveData = { meta, state: saveState };

  try {
    localStorage.setItem(STORAGE_KEY_PREFIX + slot, JSON.stringify(data));
    updateSavesIndex(meta);
  } catch {
    throw new Error("Failed to save — localStorage may be full.");
  }

  return meta;
}

export function loadGame(slot: string): SaveData | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PREFIX + slot);
    if (!raw) return null;
    return JSON.parse(raw) as SaveData;
  } catch {
    return null;
  }
}

export function deleteSave(slot: string): void {
  localStorage.removeItem(STORAGE_KEY_PREFIX + slot);
  const index = getSavesIndex().filter((s) => s.slot !== slot);
  localStorage.setItem(SAVES_INDEX_KEY, JSON.stringify(index));
}

export function getSavesIndex(): SaveMeta[] {
  try {
    const raw = localStorage.getItem(SAVES_INDEX_KEY);
    if (!raw) return [];
    return (JSON.parse(raw) as SaveMeta[]).sort(
      (a, b) => b.timestamp - a.timestamp
    );
  } catch {
    return [];
  }
}

function updateSavesIndex(meta: SaveMeta): void {
  const index = getSavesIndex().filter((s) => s.slot !== meta.slot);
  index.unshift(meta);
  localStorage.setItem(SAVES_INDEX_KEY, JSON.stringify(index));
}
