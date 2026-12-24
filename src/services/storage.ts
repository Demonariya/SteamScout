import { DEFAULT_CONFIG, type DiscoveryConfig, type GameRecord, type GameCollection, type SavedFilterProfile, type SteamScoutBackup, type PriceHistoryRecord } from "../types/steam";

const KEYS = {
  config: "steamScout.config",
  favorites: "steamScout.favorites",
  collections: "steamScout.collections",
  profiles: "steamScout.profiles",
  priceWatches: "steamScout.priceWatches",
  priceHistory: "steamScout.priceHistory"
} as const;

const clone = <T,>(value: T): T => structuredClone(value);
const storageAvailable = (): boolean => Boolean(globalThis.chrome?.storage?.local);

export async function loadConfig(): Promise<DiscoveryConfig> {
  if (!storageAvailable()) return clone(DEFAULT_CONFIG);
  const data = await chrome.storage.local.get(KEYS.config);
  const value = data[KEYS.config] as Partial<DiscoveryConfig> | undefined;
  return { ...clone(DEFAULT_CONFIG), ...(value ?? {}) };
}

export async function saveConfig(config: DiscoveryConfig): Promise<void> {
  if (storageAvailable()) await chrome.storage.local.set({ [KEYS.config]: config });
}

export async function loadFavorites(): Promise<GameRecord[]> {
  if (!storageAvailable()) return [];
  const data = await chrome.storage.local.get(KEYS.favorites);
  return Array.isArray(data[KEYS.favorites]) ? data[KEYS.favorites] as GameRecord[] : [];
}

export async function toggleFavorite(game: GameRecord): Promise<GameRecord[]> {
  const favorites = await loadFavorites();
  const next = favorites.some(item => item.appid === game.appid)
    ? favorites.filter(item => item.appid !== game.appid)
    : [...favorites, game];
  if (storageAvailable()) await chrome.storage.local.set({ [KEYS.favorites]: next });
  return next;
}

export async function loadCollections(): Promise<GameCollection[]> {
  if (!storageAvailable()) return [];
  const data = await chrome.storage.local.get(KEYS.collections);
  return Array.isArray(data[KEYS.collections]) ? data[KEYS.collections] as GameCollection[] : [];
}

export async function saveCollection(collection: GameCollection): Promise<GameCollection[]> {
  const current = await loadCollections();
  const next = current.some(item => item.id === collection.id)
    ? current.map(item => item.id === collection.id ? collection : item)
    : [...current, collection];
  if (storageAvailable()) await chrome.storage.local.set({ [KEYS.collections]: next });
  return next;
}

export async function deleteCollection(id: string): Promise<GameCollection[]> {
  const next = (await loadCollections()).filter(item => item.id !== id);
  if (storageAvailable()) await chrome.storage.local.set({ [KEYS.collections]: next });
  return next;
}

export async function setCollectionGame(collectionId: string, appid: number, included: boolean): Promise<GameCollection[]> {
  const current = await loadCollections();
  const next = current.map(collection => {
    if (collection.id !== collectionId) return collection;
    const appids = included
      ? Array.from(new Set([...collection.appids, appid]))
      : collection.appids.filter(id => id !== appid);
    return { ...collection, appids, updatedAt: Date.now() };
  });
  if (storageAvailable()) await chrome.storage.local.set({ [KEYS.collections]: next });
  return next;
}

export async function loadProfiles(): Promise<SavedFilterProfile[]> {
  if (!storageAvailable()) return [];
  const data = await chrome.storage.local.get(KEYS.profiles);
  return Array.isArray(data[KEYS.profiles]) ? data[KEYS.profiles] as SavedFilterProfile[] : [];
}

export async function saveProfile(profile: SavedFilterProfile): Promise<SavedFilterProfile[]> {
  const current = await loadProfiles();
  const next = current.some(item => item.id === profile.id)
    ? current.map(item => item.id === profile.id ? profile : item)
    : [...current, profile];
  if (storageAvailable()) await chrome.storage.local.set({ [KEYS.profiles]: next });
  return next;
}

export async function deleteProfile(id: string): Promise<SavedFilterProfile[]> {
  const next = (await loadProfiles()).filter(item => item.id !== id);
  if (storageAvailable()) await chrome.storage.local.set({ [KEYS.profiles]: next });
  return next;
}

export async function createBackup(): Promise<SteamScoutBackup> {
  const [config, favorites, collections, profiles, priceWatches, priceHistory] = await Promise.all([
    loadConfig(), loadFavorites(), loadCollections(), loadProfiles(), loadPriceWatches(), loadPriceHistory()
  ]);
  return { schemaVersion: 1, exportedAt: Date.now(), config, favorites, collections, profiles, priceWatches, priceHistory };
}

export function parseBackup(input: unknown): SteamScoutBackup {
  if (!input || typeof input !== "object") throw new Error("Backup file must contain a JSON object.");
  const value = input as Partial<SteamScoutBackup>;
  if (value.schemaVersion !== 1) throw new Error("Unsupported backup version. Expected schema version 1.");
  if (!value.config || typeof value.config !== "object") throw new Error("Backup is missing discovery settings.");
  if (!Array.isArray(value.favorites) || !Array.isArray(value.collections) || !Array.isArray(value.profiles) || (value.priceWatches !== undefined && !Array.isArray(value.priceWatches)) || (value.priceHistory !== undefined && !Array.isArray(value.priceHistory))) {
    throw new Error("Backup is missing favorites, collections, or saved profiles.");
  }
  if (value.favorites.some(game => !game || !Number.isSafeInteger(game.appid) || game.appid <= 0 || typeof game.name !== "string")) {
    throw new Error("Backup contains an invalid favorite game.");
  }
  if (value.collections.some(item => !item || typeof item.id !== "string" || typeof item.name !== "string" || !Array.isArray(item.appids) || item.appids.some(id => !Number.isSafeInteger(id) || id <= 0))) {
    throw new Error("Backup contains an invalid collection.");
  }
  if (value.profiles.some(item => !item || typeof item.id !== "string" || typeof item.name !== "string" || !item.config || typeof item.config !== "object")) {
    throw new Error("Backup contains an invalid saved profile.");
  }
  if ((value.priceWatches ?? []).some(item => !item || !Number.isSafeInteger(item.appid) || item.appid <= 0 || typeof item.name !== "string" || typeof item.country !== "string" || typeof item.currency !== "string" || !Number.isFinite(item.targetPriceMinor) || item.targetPriceMinor < 0)) {
    throw new Error("Backup contains an invalid price watch.");
  }
  if ((value.priceHistory ?? []).some(record => !record || !Number.isSafeInteger(record.appid) || record.appid <= 0 || typeof record.name !== "string" || typeof record.country !== "string" || typeof record.currency !== "string" || !Array.isArray(record.points) || record.points.some(point => !point || !Number.isFinite(point.timestamp) || !Number.isFinite(point.priceMinor) || point.priceMinor < 0))) {
    throw new Error("Backup contains invalid price history.");
  }
  return {
    schemaVersion: 1,
    exportedAt: Number.isFinite(value.exportedAt) ? Number(value.exportedAt) : Date.now(),
    config: { ...clone(DEFAULT_CONFIG), ...value.config },
    favorites: value.favorites,
    collections: value.collections,
    profiles: value.profiles,
    priceWatches: value.priceWatches ?? [],
    priceHistory: value.priceHistory ?? []
  };
}

export async function restoreBackup(backup: SteamScoutBackup): Promise<void> {
  if (!storageAvailable()) throw new Error("Browser extension storage is unavailable.");
  await chrome.storage.local.set({
    [KEYS.config]: backup.config,
    [KEYS.favorites]: backup.favorites,
    [KEYS.collections]: backup.collections,
    [KEYS.profiles]: backup.profiles,
    [KEYS.priceWatches]: backup.priceWatches ?? [],
    [KEYS.priceHistory]: backup.priceHistory ?? []
  });
}


export async function loadPriceWatches(): Promise<import("../types/steam").PriceWatch[]> {
  if (!storageAvailable()) return [];
  const data = await chrome.storage.local.get(KEYS.priceWatches);
  return Array.isArray(data[KEYS.priceWatches]) ? data[KEYS.priceWatches] as import("../types/steam").PriceWatch[] : [];
}

export async function savePriceWatch(watch: import("../types/steam").PriceWatch): Promise<import("../types/steam").PriceWatch[]> {
  const current = await loadPriceWatches();
  const next = current.some(item => item.appid === watch.appid && item.country === watch.country)
    ? current.map(item => item.appid === watch.appid && item.country === watch.country ? watch : item)
    : [...current, watch];
  if (storageAvailable()) {
    await chrome.storage.local.set({ [KEYS.priceWatches]: next });
    await chrome.alarms.create("steam-scout-price-watch", { delayInMinutes: 1, periodInMinutes: 360 });
  }
  return next;
}

export async function deletePriceWatch(appid: number, country: string): Promise<import("../types/steam").PriceWatch[]> {
  const next = (await loadPriceWatches()).filter(item => item.appid !== appid || item.country !== country);
  if (storageAvailable()) await chrome.storage.local.set({ [KEYS.priceWatches]: next });
  return next;
}


export async function loadPriceHistory(): Promise<PriceHistoryRecord[]> {
  if (!storageAvailable()) return [];
  const data = await chrome.storage.local.get(KEYS.priceHistory);
  return Array.isArray(data[KEYS.priceHistory]) ? data[KEYS.priceHistory] as PriceHistoryRecord[] : [];
}

export async function recordPriceHistory(entry: { appid: number; name: string; country: string; currency: string; priceMinor: number; timestamp?: number }): Promise<void> {
  if (!storageAvailable() || !Number.isSafeInteger(entry.appid) || entry.appid <= 0 || !Number.isFinite(entry.priceMinor) || entry.priceMinor < 0) return;
  const history = await loadPriceHistory();
  const index = history.findIndex(item => item.appid === entry.appid && item.country === entry.country);
  const record: PriceHistoryRecord = index >= 0
    ? { ...history[index], name: entry.name, currency: entry.currency, points: [...history[index].points, { timestamp: entry.timestamp ?? Date.now(), priceMinor: entry.priceMinor }].slice(-180) }
    : { appid: entry.appid, name: entry.name, country: entry.country, currency: entry.currency, points: [{ timestamp: entry.timestamp ?? Date.now(), priceMinor: entry.priceMinor }] };
  const next = index >= 0 ? history.map((item, i) => i === index ? record : item) : [...history, record];
  await chrome.storage.local.set({ [KEYS.priceHistory]: next });
}
