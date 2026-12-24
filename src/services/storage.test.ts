import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG, type SteamScoutBackup } from "../types/steam";
import { parseBackup } from "./storage";

const validBackup: SteamScoutBackup = {
  schemaVersion: 1,
  exportedAt: 1_750_000_000_000,
  config: structuredClone(DEFAULT_CONFIG),
  favorites: [{ appid: 10, name: "Test Game", supported: true, metadataStatus: "partial" }],
  collections: [{ id: "c1", name: "Co-op", description: "", appids: [10], createdAt: 1, updatedAt: 2 }],
  profiles: [{ id: "p1", name: "Budget", config: structuredClone(DEFAULT_CONFIG), createdAt: 1, updatedAt: 2 }]
};

describe("parseBackup", () => {
  it("accepts a valid versioned backup", () => {
    expect(parseBackup(validBackup)).toEqual(validBackup);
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
