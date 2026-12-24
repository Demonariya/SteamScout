import { describe, expect, it } from "vitest";
import { currencyScale, majorToMinor, minorToMajor } from "./price-utils";

describe("currency-aware price conversion", () => {
  it("uses zero decimal places for JPY and KRW", () => {
    expect(currencyScale("JPY")).toBe(1);
    expect(currencyScale("KRW")).toBe(1);
    expect(majorToMinor(1200, "JPY")).toBe(1200);
  });
  it("uses two decimal places for common fractional currencies", () => {
    expect(currencyScale("USD")).toBe(100);
    expect(majorToMinor(19.99, "USD")).toBe(1999);
    expect(minorToMajor(1999, "USD")).toBe(19.99);
  });
  it("rounds to the smallest supported currency unit", () => {
    expect(majorToMinor(10.999, "EUR")).toBe(1100);
  });
});
