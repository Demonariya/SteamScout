import type { DiscoveryConfig, GameRecord } from "../types/steam";
export function filterGames(games: GameRecord[], config: DiscoveryConfig): GameRecord[] {
  return games.filter(game => {
    const price = game.price?.final;
    if (config.freeOnly && price !== 0) return false;
    if (config.maxPriceMinor !== null) { if (price == null) return false; if (config.priceComparison === "lt" ? price >= config.maxPriceMinor : price > config.maxPriceMinor) return false; }
    if (config.multiplayer !== "any") {
      const labels = game.details?.categories?.map(c=>c.description.toLowerCase()) ?? [];
      const expected: Record<string,string[]> = {"online-coop":["online co-op"],"online-pvp":["online pvp"],"local-coop":["shared/split screen co-op","shared/split screen"],"single-player":["single-player"]};
      if (!game.details?.categories || !expected[config.multiplayer]?.some(x=>labels.includes(x))) return false;
    }
    return true;
  });
}
