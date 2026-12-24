import { DEFAULT_CONFIG, type DiscoveryConfig, type GameRecord } from "../types/steam";
const KEYS = {config:"steamScout.config",favorites:"steamScout.favorites"} as const;
const fallback = <T,>(value:T):T => structuredClone(value);
export async function loadConfig():Promise<DiscoveryConfig> {
  if (!globalThis.chrome?.storage?.local) return fallback(DEFAULT_CONFIG);
  const data = await chrome.storage.local.get(KEYS.config); const value = data[KEYS.config] as Partial<DiscoveryConfig> | undefined;
  return {...DEFAULT_CONFIG,...(value ?? {})};
}
export async function saveConfig(config:DiscoveryConfig):Promise<void> { if (globalThis.chrome?.storage?.local) await chrome.storage.local.set({[KEYS.config]:config}); }
export async function loadFavorites():Promise<GameRecord[]> {
  if (!globalThis.chrome?.storage?.local) return []; const data = await chrome.storage.local.get(KEYS.favorites);
  return Array.isArray(data[KEYS.favorites]) ? data[KEYS.favorites] as GameRecord[] : [];
}
export async function toggleFavorite(game:GameRecord):Promise<GameRecord[]> {
  const favorites = await loadFavorites(); const next = favorites.some(x=>x.appid===game.appid) ? favorites.filter(x=>x.appid!==game.appid) : [...favorites,game];
  if (globalThis.chrome?.storage?.local) await chrome.storage.local.set({[KEYS.favorites]:next}); return next;
}
