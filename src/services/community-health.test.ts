import { describe, expect, it } from "vitest";
import { analyzeCommunity } from "./community-health";
import type { SteamReviewSummary } from "../types/steam";

const summary = (positive: number, negative: number): SteamReviewSummary => ({
  review_score: 8, review_score_desc: "Very Positive",
  total_positive: positive, total_negative: negative, total_reviews: positive + negative
});

describe("Steam Community Intelligence", () => {
  it("returns insufficient data when Steam has no lifetime review summary", () => {
    expect(analyzeCommunity(undefined, undefined)).toMatchObject({ score: 0, status: "insufficient-data", confidence: "low" });
  });
  it("scores strong lifetime and recent sentiment with high confidence", () => {
    const result = analyzeCommunity(summary(9500, 500), summary(950, 50));
    expect(result.score).toBeGreaterThanOrEqual(85);
    expect(result.status).toBe("excellent");
    expect(result.confidence).toBe("high");
    expect(result.sentimentDelta).toBe(0);
  });
  it("detects recent sentiment deterioration against lifetime sentiment", () => {
    const result = analyzeCommunity(summary(800, 200), summary(30, 70));
    expect(result.sentimentDelta).toBe(-50);
    expect(result.score).toBeLessThan(70);
    expect(result.status).toBe("weak");
  });
  it("normalizes score when recent review data is unavailable and lowers confidence", () => {
    const result = analyzeCommunity(summary(90, 10), undefined);
    expect(result.score).toBeGreaterThan(80);
    expect(result.recentReviewCount).toBe(0);
    expect(result.recentPositivePercent).toBeUndefined();
    expect(result.confidence).toBe("low");
  });
  it("uses only counts returned by Steam and handles small review samples conservatively", () => {
    const result = analyzeCommunity(summary(9, 1), summary(2, 1));
    expect(result.totalReviews).toBe(10);
    expect(result.confidence).toBe("low");
    expect(result.overallPositivePercent).toBe(90);
  });
});
