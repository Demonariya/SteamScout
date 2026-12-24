import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG, type SteamScoutBackup } from "../types/steam";
import { parseBackup } from "./storage";

const validBackup: SteamScoutBackup = {
  schemaVersion: 1,
  exportedAt: 1_750_000_000_000,
  config: structuredClone(DEFAULT_CONFIG),
  favorites: [{ appid: 10, name: "Test Game", supported: true, metadataStatus: "partial" }],
  collections: [{ id: "c1", name: "Co-op", description: "", appids: [10], createdAt: 1, updatedAt: 2 }],
  profiles: [{ id: "p1", name: "Budget", config: structuredClone(DEFAULT_CONFIG), createdAt: 1, updatedAt: 2 }],
  priceWatches: [],
  priceHistory: []
};

describe("parseBackup", () => {
  it("accepts a valid versioned backup", () => {
    expect(parseBackup(validBackup)).toEqual(validBackup);
  });
  it("keeps legacy backups compatible and defaults price watches to an empty list", () => {
    const legacy = { ...validBackup } as SteamScoutBackup;
    delete legacy.priceWatches;
    delete legacy.priceHistory;
    expect(parseBackup(legacy).priceWatches).toEqual([]);
    expect(parseBackup(legacy).priceHistory).toEqual([]);
  });
  it("accepts valid price watch records", () => {
    expect(parseBackup({ ...validBackup, priceWatches: [{ appid: 10, name: "Test Game", country: "us", currency: "USD", targetPriceMinor: 500 }] }).priceWatches).toHaveLength(1);
  });
  it("rejects malformed price watch records", () => {
    expect(() => parseBackup({ ...validBackup, priceWatches: [{ appid: -1, name: "Broken", country: "us", currency: "USD", targetPriceMinor: 0 }] })).toThrow(/invalid price watch/i);
  });
  it("accepts and preserves regional price history", () => {
    const history = [{ appid: 10, name: "Test Game", country: "us", currency: "USD", points: [{ timestamp: 1, priceMinor: 500 }] }];
    expect(parseBackup({ ...validBackup, priceHistory: history }).priceHistory).toEqual(history);
  });
  it("rejects malformed price history", () => {
    expect(() => parseBackup({ ...validBackup, priceHistory: [{ appid: 10, name: "Broken", country: "us", currency: "USD", points: [{ timestamp: 1, priceMinor: -5 }] }] })).toThrow(/invalid price history/i);
  });
  it("rejects unknown schema versions", () => {
    expect(() => parseBackup({ ...validBackup, schemaVersion: 9 })).toThrow(/Unsupported backup version/);
  });
  it("rejects malformed favorite records", () => {
    expect(() => parseBackup({ ...validBackup, favorites: [{ appid: -1, name: "Broken" }] })).toThrow(/invalid favorite/i);
  });
  it("rejects malformed collection app IDs", () => {
    expect(() => parseBackup({ ...validBackup, collections: [{ id: "x", name: "Bad", appids: ["not-an-id"] }] })).toThrow(/invalid collection/i);
  });
  it("rejects missing library arrays", () => {
    expect(() => parseBackup({ schemaVersion: 1, config: DEFAULT_CONFIG })).toThrow(/missing favorites/i);
  });
});
