import { describe, expect, it } from "vitest";
import { analyzeDeal, rankDeals } from "./deal-scanner";
import type { GameRecord, PriceHistoryRecord } from "../types/steam";

const game = (overrides: Partial<GameRecord> = {}): GameRecord => ({
  appid: 10, name: "Test Game", supported: true, metadataStatus: "verified",
  price: { currency: "USD", initial: 4000, final: 2000, discount_percent: 50, initial_formatted: "$40", final_formatted: "$20" },
  reviews: { review_score: 8, review_score_desc: "Very Positive", total_positive: 900, total_negative: 100, total_reviews: 1000 },
  ...overrides
});
const history = (prices: number[]): PriceHistoryRecord => ({
  appid: 10, name: "Test Game", country: "us", currency: "USD",
  points: prices.map((priceMinor, index) => ({ priceMinor, timestamp: index + 1 }))
});

describe("deal scanner", () => {
  it("recognizes a current price at the tracked low as a strong signal", () => {
    const result = analyzeDeal(game(), history([3000, 2000]));
    expect(result.observedLow).toBe(2000);
    expect(result.verdict).toBe("excellent");
    expect(result.warnings).not.toContain("Current price is at or above its observed average.");
  });
  it("does not promote a large discount when current price is above observed average", () => {
    const result = analyzeDeal(game({ price: { currency: "USD", initial: 10000, final: 6000, discount_percent: 40, initial_formatted: "", final_formatted: "" } }), history([4000, 6000]));
    expect(result.verdict).toBe("misleading");
  });
  it("does not claim historical value with fewer than two snapshots", () => {
    const result = analyzeDeal(game(), history([2000]));
    expect(result.observedLow).toBeUndefined();
    expect(result.confidence).not.toBe("high");
  });
  it("does not award missing review data", () => {
    const result = analyzeDeal(game({ reviews: undefined }), history([2000, 2500]));
    expect(result.warnings).toContain("Steam review data is unavailable.");
    expect(result.confidence).toBe("medium");
  });
  it("ranks reliable deals ahead of misleading ones", () => {
    const excellent = game();
    const misleading = game({ appid: 11, name: "Other", price: { currency: "USD", initial: 10000, final: 6000, discount_percent: 40, initial_formatted: "", final_formatted: "" } });
    const ranked = rankDeals([misleading, excellent], [
      history([3000, 2000]),
      { ...history([4000, 6000]), appid: 11, name: "Other" }
    ], "us");
    expect(ranked[0].game.appid).toBe(10);
    expect(ranked[1].analysis.verdict).toBe("misleading");
  });
});
