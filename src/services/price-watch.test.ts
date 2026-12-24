import { describe, expect, it } from "vitest";
import { isPriceTargetReached, shouldNotifyPriceTarget } from "./price-watch";

describe("price watch thresholds", () => {
  it("triggers at or below the target", () => {
    expect(isPriceTargetReached(499, 500)).toBe(true);
    expect(isPriceTargetReached(500, 500)).toBe(true);
    expect(isPriceTargetReached(501, 500)).toBe(false);
  });
  it("does not notify twice until the price rises above target and resets", () => {
    expect(shouldNotifyPriceTarget(400, 500)).toBe(true);
    expect(shouldNotifyPriceTarget(400, 500, 123)).toBe(false);
  });
  it("rejects invalid prices", () => {
    expect(isPriceTargetReached(Number.NaN, 500)).toBe(false);
    expect(isPriceTargetReached(500, -1)).toBe(false);
  });
});
