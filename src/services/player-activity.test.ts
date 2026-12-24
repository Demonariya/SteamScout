import { describe, expect, it } from "vitest";
import { classifyPlayerActivity } from "./steam";

describe("Live Player Intelligence", () => {
  it("classifies concurrent player counts at documented thresholds", () => {
    expect(classifyPlayerActivity(150000, 100).tier).toBe("massive");
    expect(classifyPlayerActivity(25000, 100).tier).toBe("high");
    expect(classifyPlayerActivity(5000, 100).tier).toBe("active");
    expect(classifyPlayerActivity(1000, 100).tier).toBe("modest");
    expect(classifyPlayerActivity(1, 100).tier).toBe("niche");
    expect(classifyPlayerActivity(0, 100).tier).toBe("quiet");
  });
  it("normalizes invalid and negative counts without producing negative players", () => {
    expect(classifyPlayerActivity(-8, 100)).toEqual({ playerCount: 0, tier: "quiet", fetchedAt: 100 });
    expect(classifyPlayerActivity(Number.NaN, 100).playerCount).toBe(0);
  });
  it("floors fractional values and preserves the observation timestamp", () => {
    expect(classifyPlayerActivity(1234.9, 456)).toEqual({ playerCount: 1234, tier: "modest", fetchedAt: 456 });
  });
});
