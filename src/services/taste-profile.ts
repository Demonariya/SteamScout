import type { GameRecord, TasteProfile } from "../types/steam";
import { getReviewPercent } from "./filter-engine";

function rankedCounts(counts: Map<string, number>): Array<{ name: string; weight: number }> {
  const max = Math.max(0, ...counts.values());
  return [...counts.entries()].map(([name, count]) => ({ name, weight: max ? count / max : 0 }))
    .sort((a, b) => b.weight - a.weight || a.name.localeCompare(b.name));
}

export function buildTasteProfile(games: GameRecord[]): TasteProfile {
  const genres = new Map<string, number>();
  const categories = new Map<string, number>();
  const reviewScores: number[] = [];
  const prices: number[] = [];
  const discounts: number[] = [];
  const currencyCounts = new Map<string, number>();
  let multiplayer = 0;
  let singlePlayer = 0;
  for (const game of games) {
    for (const genre of game.details?.genres ?? []) {
      const key = genre.description.trim();
      if (key) genres.set(key, (genres.get(key) ?? 0) + 1);
    }
    for (const category of game.details?.categories ?? []) {
      const key = category.description.trim();
      if (!key) continue;
      categories.set(key, (categories.get(key) ?? 0) + 1);
      const normalized = key.toLowerCase();
      if (normalized.includes("multi-player") || normalized.includes("co-op") || normalized.includes("pvp")) multiplayer++;
      if (normalized === "single-player") singlePlayer++;
    }
    const review = getReviewPercent(game);
    if (review !== null) reviewScores.push(review);
    if (game.price && Number.isFinite(game.price.final) && game.price.currency) currencyCounts.set(game.price.currency, (currencyCounts.get(game.price.currency) ?? 0) + 1);
    if (game.price && Number.isFinite(game.price.discount_percent)) discounts.push(game.price.discount_percent);
  }
  const priceCurrency = [...currencyCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  if (priceCurrency) for (const game of games) if (game.price?.currency === priceCurrency && Number.isFinite(game.price.final)) prices.push(game.price.final);
  const average = (values: number[]) => values.length ? values.reduce((a, b) => a + b, 0) / values.length : undefined;
  return {
    gamesAnalyzed: games.length,
    preferredGenres: rankedCounts(genres),
    preferredCategories: rankedCounts(categories),
    multiplayerPreference: multiplayer && singlePlayer ? "mixed" : multiplayer ? "multiplayer" : singlePlayer ? "single-player" : "unknown",
    averageReviewPercent: average(reviewScores),
    averagePriceMinor: average(prices),
    priceCurrency,
    averageDiscountPercent: average(discounts)
  };
}
