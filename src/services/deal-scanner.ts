import type { DealAnalysis, GameRecord, PriceHistoryRecord } from "../types/steam";
import { getPriceInsight } from "./price-history";
import { getReviewPercent } from "./filter-engine";

export interface ScoredDeal {
  game: GameRecord;
  analysis: DealAnalysis;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Scores only verified available signals, then normalizes by the weight actually observed. */
export function analyzeDeal(game: GameRecord, history?: PriceHistoryRecord): DealAnalysis {
  const price = game.price;
  const reasons: string[] = [];
  const warnings: string[] = [];
  const components: Array<{ score: number; weight: number }> = [];
  const discount = price?.discount_percent;
  const current = price?.final;
  const original = price?.initial;
  const validDiscount = discount != null && Number.isFinite(discount) && discount > 0
    && current != null && original != null && original > current;

  if (validDiscount) {
    components.push({ score: clamp(discount, 0, 75) / 75 * 30, weight: 30 });
    reasons.push(`${discount}% verified Steam discount`);
  } else {
    warnings.push("A valid discounted price is unavailable.");
  }

  let observedLow: number | undefined;
  let observedAverage: number | undefined;
  let historySamples = 0;
  if (history && history.appid === game.appid && history.points.length >= 2 && current != null) {
    const insight = getPriceInsight(history);
    if (insight && insight.samples >= 2) {
      observedLow = insight.lowest;
      observedAverage = insight.average;
      historySamples = insight.samples;
      const premium = insight.lowest > 0 ? Math.max(0, (current - insight.lowest) / insight.lowest) : current > 0 ? 1 : 0;
      components.push({ score: 25 * (1 - clamp(premium / 0.5, 0, 1)), weight: 25 });
      components.push({ score: current <= insight.average ? 15 : 0, weight: 15 });
      if (current <= insight.lowest) reasons.push("Matches or beats the lowest price observed during tracking.");
      else if (current < insight.average) reasons.push("Below the observed regional average.");
      else warnings.push("Current price is at or above its observed average.");
      if (insight.lowest > 0 && current > insight.lowest * 1.15) warnings.push("Current price is more than 15% above the tracked low.");
    } else {
      warnings.push("Not enough regional price snapshots for historical comparison.");
    }
  } else {
    warnings.push("No matching regional price history with at least two snapshots.");
  }

  const reviewPercent = getReviewPercent(game) ?? undefined;
  const reviewCount = game.reviews?.total_reviews;
  if (reviewPercent != null && reviewCount != null && reviewCount > 0) {
    const quality = clamp((reviewPercent - 50) / 50, 0, 1);
    const volume = clamp(Math.log10(reviewCount + 1) / 4, 0.25, 1);
    components.push({ score: 25 * quality * volume, weight: 25 });
    reasons.push(`${reviewPercent.toFixed(1)}% positive from ${reviewCount.toLocaleString()} reviews`);
  } else {
    warnings.push("Steam review data is unavailable.");
  }

  const totalWeight = components.reduce((sum, item) => sum + item.weight, 0);
  const score = totalWeight > 0
    ? Math.round(components.reduce((sum, item) => sum + item.score, 0) / totalWeight * 100)
    : 0;
  const confidence: DealAnalysis["confidence"] = totalWeight >= 90 && historySamples >= 2 ? "high"
    : totalWeight >= 55 ? "medium" : "low";
  const misleading = validDiscount && ((observedAverage != null && current! >= observedAverage)
    || (observedLow != null && observedLow > 0 && current! > observedLow * 1.15));
  const verdict: DealAnalysis["verdict"] = !validDiscount ? "insufficient-data"
    : misleading ? "misleading"
    : confidence === "low" ? "insufficient-data"
    : score >= 75 && confidence === "high" ? "excellent"
    : score >= 55 ? "good" : "ordinary";

  return { appid: game.appid, score, confidence, verdict, reasons, warnings, observedLow, observedAverage, reviewPercent };
}

export function rankDeals(games: GameRecord[], histories: PriceHistoryRecord[], country: string): ScoredDeal[] {
  return games.map(game => {
    const history = histories.find(item => item.appid === game.appid && item.country.toLowerCase() === country.toLowerCase());
    return { game, analysis: analyzeDeal(game, history) };
  })
    .filter(item => item.game.price?.discount_percent != null && item.game.price.discount_percent > 0)
    .sort((a, b) => {
      const verdictOrder: Record<DealAnalysis["verdict"], number> = { excellent: 0, good: 1, ordinary: 2, misleading: 3, "insufficient-data": 4 };
      return verdictOrder[a.analysis.verdict] - verdictOrder[b.analysis.verdict]
        || b.analysis.score - a.analysis.score
        || (b.game.price?.discount_percent ?? 0) - (a.game.price?.discount_percent ?? 0);
    });
}
