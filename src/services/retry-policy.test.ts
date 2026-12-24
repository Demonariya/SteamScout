import { describe, expect, it } from "vitest";
import { getMaxSteamRetries, getSteamRetryDelayMs, isRetryableSteamStatus } from "./retry-policy";

describe("Steam transient retry policy", () => {
  it("retries rate limits and transient server errors only", () => {
    for (const status of [429, 500, 502, 503, 504]) expect(isRetryableSteamStatus(status)).toBe(true);
    for (const status of [200, 400, 401, 403, 404, 501]) expect(isRetryableSteamStatus(status)).toBe(false);
  });

  it("uses capped exponential fallback delays", () => {
    expect(getSteamRetryDelayMs(null, 0)).toBe(300);
    expect(getSteamRetryDelayMs(null, 1)).toBe(600);
    expect(getSteamRetryDelayMs(null, 2)).toBe(1_200);
    expect(getSteamRetryDelayMs(null, 8)).toBe(2_000);
  });

  it("honors Retry-After seconds but caps long waits", () => {
    expect(getSteamRetryDelayMs("1", 0)).toBe(1_000);
    expect(getSteamRetryDelayMs("30", 0)).toBe(2_000);
    expect(getSteamRetryDelayMs("0", 0)).toBe(0);
  });

  it("supports Retry-After HTTP dates", () => {
    const now = Date.parse("Wed, 21 Oct 2015 07:27:00 GMT");
    expect(getSteamRetryDelayMs("Wed, 21 Oct 2015 07:27:01 GMT", 0, now)).toBe(1_000);
    expect(getSteamRetryDelayMs("invalid-date", 0, now)).toBe(300);
  });

  it("limits retries to two additional attempts", () => {
    expect(getMaxSteamRetries()).toBe(2);
  });
});
