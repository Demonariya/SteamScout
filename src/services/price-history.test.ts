import { describe, expect, it } from "vitest";
import { getPriceInsight } from "./price-history";

const record = (prices: number[]) => ({
  appid: 10, name: "Test", country: "us", currency: "USD",
  points: prices.map((priceMinor, index) => ({ timestamp: index + 1, priceMinor }))
});

describe("getPriceInsight", () => {
  it("summarizes a price series and identifies a recorded low", () => {
    expect(getPriceInsight(record([1000, 800, 900]))).toEqual({
      latest: 900, lowest: 800, highest: 1000, average: 900,
      samples: 3, changePercent: -10, signal: "at-average"
    });
    expect(getPriceInsight(record([1000, 800]))?.signal).toBe("record-low");
  });
  it("identifies a price below the observed average", () => {
    expect(getPriceInsight(record([1000, 900, 800]))?.signal).toBe("record-low");
    expect(getPriceInsight(record([800, 1000, 900]))?.signal).toBe("at-average");
    expect(getPriceInsight(record([1000, 900, 950, 925]))?.signal).toBe("below-average");
    expect(getPriceInsight(record([800, 900, 1000]))?.signal).toBe("above-average");
  });
  it("returns null for an empty series", () => {
    expect(getPriceInsight(record([]))).toBeNull();
  });
  it("does not claim a trend with one sample", () => {
    expect(getPriceInsight(record([500]))?.signal).toBe("insufficient-data");
  });
});
