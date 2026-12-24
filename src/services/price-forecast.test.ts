import { describe, expect, it } from "vitest";
import { forecastPrice, rankPriceForecasts } from "./price-forecast";
import type { PriceHistoryRecord } from "../types/steam";

const day = 86_400_000;
const record = (prices: number[], daysApart = 7): PriceHistoryRecord => ({
  appid: 42, name: "Test Game", country: "us", currency: "USD",
  points: prices.map((priceMinor, index) => ({ timestamp: index * daysApart * day, priceMinor }))
});

describe("forecastPrice", () => {
  it("keeps forecasts unavailable when local history is too short", () => {
    const result = forecastPrice(record([1000, 900, 950]));
    expect(result?.estimatedPriceDropChance).toBeNull();
    expect(result?.recommendation).toBe("insufficient-data");
  });

  it("recognizes a current recorded low without claiming a probability", () => {
    const result = forecastPrice(record([1200, 1100, 1000, 950, 900]));
    expect(result?.recommendation).toBe("buy-now");
    expect(result?.estimatedPriceDropChance).toBeNull();
    expect(result?.reasons.some(reason => reason.includes("lowest price"))).toBe(true);
  });

  it("calculates a bounded heuristic probability only with enough observations", () => {
    const result = forecastPrice(record([1000, 1200, 1100, 1250, 1150, 1300], 10));
    expect(result?.estimatedPriceDropChance).not.toBeNull();
    expect(result!.estimatedPriceDropChance).toBeGreaterThanOrEqual(5);
    expect(result!.estimatedPriceDropChance).toBeLessThanOrEqual(85);
    expect(result?.recommendation).not.toBe("insufficient-data");
  });

  it("ignores other regions and ranks eligible local records", () => {
    const records = [record([1000, 900, 950, 850, 800], 10), { ...record([1000, 900, 950, 850, 800], 10), country: "gb", appid: 43 }];
    expect(rankPriceForecasts(records, "us")).toHaveLength(1);
    expect(rankPriceForecasts(records, "us")[0].appid).toBe(42);
  });

  it("returns null for an empty price history", () => {
    expect(forecastPrice(record([]))).toBeNull();
  });
});
