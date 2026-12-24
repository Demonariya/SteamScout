import { describe, expect, it } from "vitest";
import { buildTasteProfile } from "./taste-profile";
import { rankRecommendations, scoreRecommendation } from "./recommendations";
import type { GameRecord } from "../types/steam";

const makeGame = (appid: number, genre: string, category: string, review = 90, price = 2000): GameRecord => ({
  appid, name: `Game ${appid}`, supported: true, metadataStatus: "verified",
  price: { currency: "USD", initial: price, final: price, discount_percent: 0, initial_formatted: "", final_formatted: "" },
  details: { steam_appid: appid, name: `Game ${appid}`, genres: [{ id: "1", description: genre }], categories: [{ id: 1, description: category }] },
  reviews: { review_score: 8, review_score_desc: "Very Positive", total_positive: review, total_negative: 100-review, total_reviews: 100 }
});

describe("Steam Discovery Intelligence", () => {
  it("builds weighted preferences only from available Steam metadata", () => {
    const profile = buildTasteProfile([makeGame(1, "RPG", "Online Co-op"), makeGame(2, "RPG", "Single-player")]);
    expect(profile.gamesAnalyzed).toBe(2);
    expect(profile.preferredGenres[0]).toEqual({ name: "RPG", weight: 1 });
    expect(profile.multiplayerPreference).toBe("mixed");
    expect(profile.averageReviewPercent).toBe(90);
  });
  it("explains genre and multiplayer matches", () => {
    const profile = buildTasteProfile([makeGame(1, "RPG", "Online Co-op")]);
    const result = scoreRecommendation(makeGame(3, "RPG", "Online Co-op"), profile);
    expect(result.score).toBe(100);
    expect(result.reasons.some(reason => reason.includes("RPG"))).toBe(true);
  });
  it("excludes already saved games and unverified candidates", () => {
    const profile = buildTasteProfile([makeGame(1, "RPG", "Single-player")]);
    const unverified = { ...makeGame(4, "RPG", "Single-player"), metadataStatus: "partial" as const };
    expect(rankRecommendations([makeGame(1, "RPG", "Single-player"), makeGame(2, "RPG", "Single-player"), unverified], profile, [1, 2])).toHaveLength(0);
  });
  it("does not invent profile matches when candidate metadata is missing", () => {
    const profile = buildTasteProfile([makeGame(1, "RPG", "Single-player")]);
    const candidate = { ...makeGame(2, "Action", "Single-player"), details: undefined };
    const result = scoreRecommendation(candidate, profile);
    expect(result.confidence).toBe("low");
    expect(result.reasons.some(reason => /genre|gameplay features|multiplayer|single-player/i.test(reason))).toBe(false);
  });
});
