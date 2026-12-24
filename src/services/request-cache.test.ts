import { beforeEach, describe, expect, it } from "vitest";
import { clearRequestCache, getCachedResponse, getSteamResponseCacheTtl, setCachedResponse } from "./request-cache";

describe("Steam response cache", () => {
  beforeEach(() => clearRequestCache());

  it("returns cached values until the TTL expires", () => {
    setCachedResponse("key", { value: 7 }, 100, 1_000);
    expect(getCachedResponse("key", 1_099)).toEqual({ value: 7 });
    expect(getCachedResponse("key", 1_100)).toBeUndefined();
  });

  it("clones values on write and read", () => {
    const original = { nested: { value: 1 } };
    setCachedResponse("key", original, 100, 0);
    original.nested.value = 2;
    const first = getCachedResponse<typeof original>("key", 1);
    expect(first?.nested.value).toBe(1);
    first!.nested.value = 3;
    expect(getCachedResponse<typeof original>("key", 2)?.nested.value).toBe(1);
  });

  it("does not cache responses with a non-positive or invalid TTL", () => {
    setCachedResponse("zero", "value", 0, 0);
    setCachedResponse("negative", "value", -1, 0);
    expect(getCachedResponse("zero", 1)).toBeUndefined();
    expect(getCachedResponse("negative", 1)).toBeUndefined();
  });

  it("uses endpoint-specific TTLs and excludes live player API hosts", () => {
    expect(getSteamResponseCacheTtl("https://store.steampowered.com/api/storesearch/?term=abc")).toBe(60_000);
    expect(getSteamResponseCacheTtl("https://store.steampowered.com/api/appdetails?appids=1")).toBe(300_000);
    expect(getSteamResponseCacheTtl("https://store.steampowered.com/appreviews/1?json=1")).toBe(600_000);
    expect(getSteamResponseCacheTtl("https://store.steampowered.com/api/featuredcategories/")).toBe(180_000);
    expect(getSteamResponseCacheTtl("https://api.steampowered.com/ISteamUserStats/GetNumberOfCurrentPlayers/v1/")).toBe(0);
  });

  it("does not cache unknown hosts or malformed URLs", () => {
    expect(getSteamResponseCacheTtl("https://example.com/api/appdetails")).toBe(0);
    expect(getSteamResponseCacheTtl("not a URL")).toBe(0);
  });
});
