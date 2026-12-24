interface CacheEntry {
  expiresAt: number;
  value: unknown;
}

const MAX_ENTRIES = 200;
const entries = new Map<string, CacheEntry>();

/** Return a clone so callers cannot mutate the cached response object. */
export function getCachedResponse<T>(key: string, now = Date.now()): T | undefined {
  const entry = entries.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt <= now) {
    entries.delete(key);
    return undefined;
  }
  return structuredClone(entry.value) as T;
}

export function setCachedResponse<T>(key: string, value: T, ttlMs: number, now = Date.now()): void {
  if (!key || !Number.isFinite(ttlMs) || ttlMs <= 0) return;
  if (entries.has(key)) entries.delete(key);
  while (entries.size >= MAX_ENTRIES) {
    const oldestKey = entries.keys().next().value as string | undefined;
    if (oldestKey === undefined) break;
    entries.delete(oldestKey);
  }
  entries.set(key, { value: structuredClone(value), expiresAt: now + ttlMs });
}

export function clearRequestCache(): void {
  entries.clear();
}

export function getSteamResponseCacheTtl(url: string): number {
  try {
    const parsed = new URL(url);
    if (parsed.hostname !== "store.steampowered.com") return 0;
    if (parsed.pathname === "/api/storesearch/") return 60_000;
    if (parsed.pathname === "/api/appdetails") return 5 * 60_000;
    if (parsed.pathname.startsWith("/appreviews/")) return 10 * 60_000;
    if (parsed.pathname === "/api/featuredcategories/") return 3 * 60_000;
    return 0;
  } catch {
    return 0;
  }
}
