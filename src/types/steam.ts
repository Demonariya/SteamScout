export interface SteamSearchItem {
  appid: number; name: string; tiny_image?: string;
  price?: { currency: string; initial: number; final: number; discount_percent: number; initial_formatted: string; final_formatted: string };
  platforms?: { windows?: boolean; mac?: boolean; linux?: boolean }; supported: boolean;
}
export interface SteamAppDetails {
  steam_appid: number; name: string; short_description?: string; header_image?: string;
  developers?: string[]; publishers?: string[]; release_date?: { coming_soon: boolean; date: string };
  price_overview?: { currency: string; initial: number; final: number; discount_percent: number; initial_formatted: string; final_formatted: string };
  categories?: Array<{ id: number; description: string }>;
  genres?: Array<{ id: string; description: string }>;
  platforms?: { windows: boolean; mac: boolean; linux: boolean };
  screenshots?: Array<{ id: number; path_thumbnail: string; path_full: string }>;
}
export interface GameRecord extends SteamSearchItem { details?: SteamAppDetails; metadataStatus: "verified" | "partial" | "unavailable"; }
export interface DiscoveryConfig {
  country: string; language: string; currency: string; maxPriceMinor: number | null;
  priceComparison: "lt" | "lte"; multiplayer: "any" | "online-coop" | "online-pvp" | "local-coop" | "single-player"; freeOnly: boolean;
}
export const DEFAULT_CONFIG: DiscoveryConfig = { country:"ua", language:"english", currency:"UAH", maxPriceMinor:3100, priceComparison:"lt", multiplayer:"online-coop", freeOnly:false };
