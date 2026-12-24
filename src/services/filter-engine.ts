import type { CustomFilterRule, DiscoveryConfig, GameRecord } from "../types/steam";

export function getReviewPercent(game: GameRecord): number | null {
  const reviews = game.reviews;
  if (!reviews || reviews.total_reviews <= 0) return null;
  return (reviews.total_positive / reviews.total_reviews) * 100;
}

function matchesCustomRule(game: GameRecord, rule: CustomFilterRule): boolean {
  if (rule.field === "genre") {
    const genres = game.details?.genres?.map(item => item.description.toLocaleLowerCase()) ?? [];
    if (rule.operator !== "contains") return false;
    return genres.some(genre => genre.includes(String(rule.value).trim().toLocaleLowerCase()));
  }
  const actual = rule.field === "price" ? game.price?.final
    : rule.field === "discount" ? game.price?.discount_percent
    : rule.field === "reviewPercent" ? getReviewPercent(game)
    : game.reviews?.total_reviews;
  if (actual == null || !Number.isFinite(actual)) return false;
  const expected = Number(rule.value);
  if (!Number.isFinite(expected)) return false;
  switch (rule.operator) {
    case "gte": return actual >= expected;
    case "lte": return actual <= expected;
    case "eq": return actual === expected;
    default: return false;
  }
}

function matchesCustomRules(game: GameRecord, config: DiscoveryConfig): boolean {
  const rules = config.customRules ?? [];
  if (rules.length === 0) return true;
  const matches = rules.map(rule => matchesCustomRule(game, rule));
  if (config.customLogic === "or") return matches.some(Boolean);
  if (config.customLogic === "not") return !matches.some(Boolean);
  return matches.every(Boolean);
}

export function filterGames(games: GameRecord[], config: DiscoveryConfig): GameRecord[] {
  return games.filter(game => {
    const price = game.price?.final;
    if (config.freeOnly && price !== 0) return false;
    if (config.maxPriceMinor !== null) {
      if (price == null) return false;
      if (config.priceComparison === "lt" ? price >= config.maxPriceMinor : price > config.maxPriceMinor) return false;
    }
    if (config.multiplayer !== "any") {
      const labels = game.details?.categories?.map(category => category.description.toLocaleLowerCase()) ?? [];
      const expected: Record<string, string[]> = {
        "online-coop": ["online co-op"], "online-pvp": ["online pvp"],
        "local-coop": ["shared/split screen co-op", "shared/split screen"], "single-player": ["single-player"]
      };
      if (!game.details?.categories || !expected[config.multiplayer]?.some(label => labels.includes(label))) return false;
    }
    if (config.genre && config.genre !== "any") {
      const genres = game.details?.genres?.map(item => item.description.toLocaleLowerCase()) ?? [];
      if (!genres.includes(config.genre.toLocaleLowerCase())) return false;
    }
    if (config.minDiscount > 0 && (price == null || (game.price?.discount_percent ?? 0) < config.minDiscount)) return false;
    if (config.minReviewPercent !== null) {
      const score = getReviewPercent(game);
      if (score === null || score < config.minReviewPercent) return false;
    }
    if (config.minReviewCount !== null && (game.reviews?.total_reviews == null || game.reviews.total_reviews < config.minReviewCount)) return false;
    if (!matchesCustomRules(game, config)) return false;
    return true;
  });
}
