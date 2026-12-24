import type { CommunityHealth, SteamReviewSummary } from "../types/steam";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function analyzeCommunity(
  overall: SteamReviewSummary | undefined,
  recent: SteamReviewSummary | undefined
): CommunityHealth {
  if (!overall || overall.total_reviews <= 0) {
    return { score: 0, confidence: "low", status: "insufficient-data", totalReviews: 0, overallPositivePercent: 0, recentReviewCount: 0 };
  }

  const overallPositivePercent = overall.total_positive / overall.total_reviews * 100;
  const recentReviewCount = recent?.total_reviews ?? 0;
  const recentPositivePercent = recentReviewCount > 0
    ? recent!.total_positive / recentReviewCount * 100
    : undefined;
  const sentimentDelta = recentPositivePercent === undefined ? undefined : recentPositivePercent - overallPositivePercent;

  // Weights: lifetime sentiment 50%, review volume 25%, recent sentiment 25%.
  const sentimentPoints = overallPositivePercent * 0.5;
  const volumePoints = clamp(Math.log10(overall.total_reviews + 1) / 5 * 25, 0, 25);
  const availableWeight = recentPositivePercent === undefined ? 75 : 100;
  const momentumPoints = recentPositivePercent === undefined ? 0 : clamp(50 + sentimentDelta! * 2, 0, 100) * 0.25;
  const score = Math.round((sentimentPoints + volumePoints + momentumPoints) / availableWeight * 100);

  const confidence: CommunityHealth["confidence"] =
    overall.total_reviews >= 1000 && recentReviewCount >= 100 ? "high" :
    overall.total_reviews >= 100 && recentReviewCount >= 20 ? "medium" : "low";
  const status: CommunityHealth["status"] =
    score >= 85 ? "excellent" : score >= 70 ? "healthy" : score >= 50 ? "mixed" : "weak";

  return {
    score, confidence, status, totalReviews: overall.total_reviews,
    overallPositivePercent: Math.round(overallPositivePercent * 10) / 10,
    recentReviewCount,
    ...(recentPositivePercent === undefined ? {} : {
      recentPositivePercent: Math.round(recentPositivePercent * 10) / 10,
      sentimentDelta: Math.round(sentimentDelta! * 10) / 10
    })
  };
}
