import type { GameRecord, SteamAppDetails, SteamReviewSummary, SteamSearchItem } from "../types/steam";
import { analyzeCommunity } from "./community-health";
const BASE = "https://store.steampowered.com";
const timeoutMs = 12_000;

async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const controller = new AbortController();
  const abortFromCaller = () => controller.abort();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  if (signal?.aborted) controller.abort();
  else signal?.addEventListener("abort", abortFromCaller, { once: true });
  try {
    const response = await fetch(url, { signal: controller.signal, credentials: "omit", headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error(`Steam returned HTTP ${response.status}`);
    return await response.json() as T;
  } catch (error) {
    if (signal?.aborted) throw new DOMException("The request was aborted.", "AbortError");
    if (controller.signal.aborted) throw new Error("Steam request timed out after 12 seconds.");
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abortFromCaller);
  }
}

export async function searchSteamGames(query: string, country: string, language: string, signal?: AbortSignal): Promise<SteamSearchItem[]> {
  const url = new URL(`${BASE}/api/storesearch/`);
  url.search = new URLSearchParams({ term: query, l: language, cc: country }).toString();
  const data = await fetchJson<{ items?: SteamSearchItem[] }>(url.toString(), signal);
  return data.items ?? [];
}

export async function getAppDetails(appid: number, country: string, language: string, signal?: AbortSignal): Promise<SteamAppDetails | null> {
  const url = new URL(`${BASE}/api/appdetails`);
  url.search = new URLSearchParams({ appids: String(appid), cc: country, l: language }).toString();
  const data = await fetchJson<Record<string, { success: boolean; data?: SteamAppDetails }>>(url.toString(), signal);
  const result = data[String(appid)];
  return result?.success ? result.data ?? null : null;
}

export async function getReviewSummary(appid: number, signal?: AbortSignal): Promise<SteamReviewSummary | undefined> {
  const url = new URL(`${BASE}/appreviews/${appid}`);
  url.search = new URLSearchParams({ json: "1", language: "all", num_per_page: "1", purchase_type: "all" }).toString();
  const data = await fetchJson<{ success: number; query_summary?: { review_score: number; review_score_desc: string; total_positive: number; total_negative: number; total_reviews: number } }>(url.toString(), signal);
  if (data.success !== 1 || !data.query_summary || data.query_summary.total_reviews <= 0) return undefined;
  return data.query_summary;
}

export async function getRecentReviewSummary(appid: number, signal?: AbortSignal): Promise<SteamReviewSummary | undefined> {
  const url = new URL(`${BASE}/appreviews/${appid}`);
  url.search = new URLSearchParams({ json: "1", language: "all", num_per_page: "1", purchase_type: "all", filter: "recent" }).toString();
  const data = await fetchJson<{ success: number; query_summary?: SteamReviewSummary }>(url.toString(), signal);
  if (data.success !== 1 || !data.query_summary || data.query_summary.total_reviews <= 0) return undefined;
  return data.query_summary;
}

export async function enrichGame(item: SteamSearchItem, country: string, language: string, signal?: AbortSignal): Promise<GameRecord> {
  try {
    const details = await getAppDetails(item.appid, country, language, signal);
    const [reviews, recentReviews] = await Promise.all([
      getReviewSummary(item.appid, signal).catch(error => {
        if (signal?.aborted || (error instanceof DOMException && error.name === "AbortError")) throw error;
        return undefined;
      }),
      getRecentReviewSummary(item.appid, signal).catch(error => {
        if (signal?.aborted || (error instanceof DOMException && error.name === "AbortError")) throw error;
        return undefined;
      })
    ]);
    const community = analyzeCommunity(reviews, recentReviews);
    const price = details?.price_overview;
    const enrichedPrice = item.price ?? (price ? {
      currency: price.currency, initial: price.initial, final: price.final,
      discount_percent: price.discount_percent, initial_formatted: price.initial_formatted,
      final_formatted: price.final_formatted
    } : undefined);
    return { ...item, price: enrichedPrice, details: details ?? undefined, reviews, community, metadataStatus: details ? "verified" : "partial" };
  } catch (error) {
    if (signal?.aborted || (error instanceof DOMException && error.name === "AbortError")) throw error;
    return { ...item, metadataStatus: "partial" };
  }
}

export function isMultiplayerVerified(game: GameRecord, mode: string): boolean {
  const categories = game.details?.categories?.map(c => c.description.toLowerCase()) ?? [];
  const mapping: Record<string, string[]> = {
    "online-coop": ["online co-op"], "online-pvp": ["online pvp"],
    "local-coop": ["shared/split screen co-op", "shared/split screen"], "single-player": ["single-player"],
  };
  if (!game.details?.categories) return false;
  return (mapping[mode] ?? []).some(label => categories.includes(label));
}

export function getStoreUrl(appid: number): string { return `${BASE}/app/${appid}/`; }


export async function getSteamSpecials(country: string, language: string, signal?: AbortSignal): Promise<SteamSearchItem[]> {
  const url = new URL(`${BASE}/api/featuredcategories/`);
  url.search = new URLSearchParams({ cc: country, l: language }).toString();
  const data = await fetchJson<{ specials?: { items?: Array<{ id: number; name: string; header_image?: string }> } }>(url.toString(), signal);
  return (data.specials?.items ?? [])
    .filter(item => Number.isSafeInteger(item.id) && item.id > 0 && typeof item.name === "string")
    .map(item => ({
      appid: item.id, name: item.name, tiny_image: item.header_image,
      supported: true
    }));
}
