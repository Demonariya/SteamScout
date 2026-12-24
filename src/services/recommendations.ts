import type { GameRecord, GameRecommendation, TasteProfile } from "../types/steam";
import { getReviewPercent } from "./filter-engine";

export function scoreRecommendation(game: GameRecord, profile: TasteProfile): GameRecommendation {
  const reasons: string[] = [];
  let score = 0;
  let available = 0;
  const genreMatches = (game.details?.genres ?? []).flatMap(item => {
    const match = profile.preferredGenres.find(pref => pref.name.toLowerCase() === item.description.toLowerCase());
    return match ? [match] : [];
  });
  if (profile.preferredGenres.length && game.details?.genres) {
    available += 40;
    if (genreMatches.length) {
      const contribution = Math.min(40, 25 + Math.max(...genreMatches.map(item => item.weight)) * 15);
      score += contribution;
      reasons.push(`Matches your ${genreMatches[0].name} preference.`);
    }
  }
  const categories = (game.details?.categories ?? []).map(item => item.description.toLowerCase());
  const categoryMatches = profile.preferredCategories.filter(item => categories.includes(item.name.toLowerCase()));
  if (profile.preferredCategories.length && game.details?.categories) {
    available += 20;
    if (categoryMatches.length) {
      score += Math.min(20, 10 + Math.max(...categoryMatches.map(item => item.weight)) * 10);
      reasons.push(`Shares ${categoryMatches[0].name} gameplay features with games you saved.`);
    }
  }
  if (profile.multiplayerPreference !== "unknown" && game.details?.categories) {
    available += 15;
    const hasMulti = categories.some(value => value.includes("multi-player") || value.includes("co-op") || value.includes("pvp"));
    const hasSingle = categories.includes("single-player");
    const matches = profile.multiplayerPreference === "mixed" || (profile.multiplayerPreference === "multiplayer" && hasMulti)
      || (profile.multiplayerPreference === "single-player" && hasSingle);
    if (matches) { score += 15; reasons.push(profile.multiplayerPreference === "multiplayer" ? "Fits your multiplayer preference." : profile.multiplayerPreference === "single-player" ? "Fits your single-player preference." : "Matches the mix of play modes in your library."); }
  }
  const review = getReviewPercent(game);
  if (review !== null && profile.averageReviewPercent !== undefined) {
    available += 15;
    if (review >= profile.averageReviewPercent - 5) { score += 15; reasons.push(`Steam reviews are ${review.toFixed(0)}% positive, in line with your saved games.`); }
  }
  if (game.price && profile.averagePriceMinor !== undefined && game.price.currency === profile.priceCurrency) {
    available += 10;
    if (game.price.final <= profile.averagePriceMinor * 1.15) { score += 10; reasons.push("Regional price is close to or below your usual saved-game price."); }
  }
  if (game.price && profile.averageDiscountPercent !== undefined) {
    available += 10;
    if (game.price.discount_percent >= profile.averageDiscountPercent) {
      score += 10;
      reasons.push("Current discount meets or exceeds the discount level seen in your saved games.");
    }
  }
  if (!reasons.length) reasons.push("Candidate retrieved from the live Steam Store; profile overlap is limited.");
  const confidence = available >= 75 ? "high" : available >= 40 ? "medium" : "low";
  return { game, score: available ? Math.round(score / available * 100) : 0, confidence, reasons };
}

export function rankRecommendations(candidates: GameRecord[], profile: TasteProfile, excludedAppIds: number[] = []): GameRecommendation[] {
  const excluded = new Set(excludedAppIds);
  return candidates.filter(game => !excluded.has(game.appid) && game.metadataStatus === "verified")
    .map(game => scoreRecommendation(game, profile))
    .sort((a, b) => b.score - a.score || (b.game.reviews?.total_reviews ?? 0) - (a.game.reviews?.total_reviews ?? 0));
}
