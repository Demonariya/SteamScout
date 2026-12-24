export interface SteamSearchItem {
  appid: number; name: string; tiny_image?: string;
  price?: { currency: string; initial: number; final: number; discount_percent: number; initial_formatted: string; final_formatted: string };
  platforms?: { windows?: boolean; mac?: boolean; linux?: boolean }; supported: boolean;
}
export interface SteamReviewSummary { review_score: number; review_score_desc: string; total_positive: number; total_negative: number; total_reviews: number; }
export interface SteamAppDetails {
  steam_appid: number; name: string; short_description?: string; header_image?: string;
  developers?: string[]; publishers?: string[]; release_date?: { coming_soon: boolean; date: string };
  price_overview?: { currency: string; initial: number; final: number; discount_percent: number; initial_formatted: string; final_formatted: string };
  categories?: Array<{ id: number; description: string }>;
  genres?: Array<{ id: string; description: string }>;
  platforms?: { windows: boolean; mac: boolean; linux: boolean };
  screenshots?: Array<{ id: number; path_thumbnail: string; path_full: string }>;
  metacritic?: { score: number; url?: string };
}
export interface LivePlayerActivity { playerCount: number; tier: "massive" | "high" | "active" | "modest" | "niche" | "quiet"; fetchedAt: number; }
export interface CommunityHealth {
  score: number;
  confidence: "high" | "medium" | "low";
  status: "excellent" | "healthy" | "mixed" | "weak" | "insufficient-data";
  totalReviews: number;
  overallPositivePercent: number;
  recentReviewCount: number;
  recentPositivePercent?: number;
  sentimentDelta?: number;
}
export interface GameRecord extends SteamSearchItem { details?: SteamAppDetails; reviews?: SteamReviewSummary; community?: CommunityHealth; livePlayers?: LivePlayerActivity; metadataStatus: "verified" | "partial" | "unavailable"; }
export type CustomFilterField = "price" | "discount" | "reviewPercent" | "reviewCount" | "genre";
export type CustomFilterOperator = "gte" | "lte" | "eq" | "contains";
export interface CustomFilterRule { id: string; field: CustomFilterField; operator: CustomFilterOperator; value: string | number; }
export interface DiscoveryConfig {
  country: string; language: string; currency: string; maxPriceMinor: number | null;
  priceComparison: "lt" | "lte";
  multiplayer: "any" | "online-coop" | "online-pvp" | "local-coop" | "single-player";
  freeOnly: boolean; genre: string; minDiscount: number; minReviewPercent: number | null;
  minReviewCount: number | null; customLogic: "and" | "or" | "not"; customRules: CustomFilterRule[];
}
export const DEFAULT_CONFIG: DiscoveryConfig = {
  country:"ua", language:"english", currency:"UAH", maxPriceMinor:3100, priceComparison:"lt",
  multiplayer:"online-coop", freeOnly:false, genre:"any", minDiscount:0,
  minReviewPercent:null, minReviewCount:null, customLogic:"and", customRules:[]
};

export interface GameCollection {
  id: string;
  name: string;
  description: string;
  appids: number[];
  createdAt: number;
  updatedAt: number;
}
export interface SavedFilterProfile {
  id: string;
  name: string;
  config: DiscoveryConfig;
  createdAt: number;
  updatedAt: number;
}
export interface SteamScoutBackup {
  schemaVersion: 1;
  exportedAt: number;
  config: DiscoveryConfig;
  favorites: GameRecord[];
  collections: GameCollection[];
  profiles: SavedFilterProfile[];
  priceWatches?: PriceWatch[];
  priceHistory?: PriceHistoryRecord[];
}


export interface PriceWatch {
  appid: number;
  name: string;
  country: string;
  currency: string;
  targetPriceMinor: number;
  lastPriceMinor?: number;
  lastCheckedAt?: number;
  notifiedAt?: number;
}


export interface PriceHistoryPoint {
  timestamp: number;
  priceMinor: number;
}
export interface PriceHistoryRecord {
  appid: number;
  name: string;
  country: string;
  currency: string;
  points: PriceHistoryPoint[];
}


export interface DealAnalysis {
  appid: number;
  score: number;
  confidence: "high" | "medium" | "low";
  verdict: "excellent" | "good" | "ordinary" | "misleading" | "insufficient-data";
  reasons: string[];
  warnings: string[];
  observedLow?: number;
  observedAverage?: number;
  reviewPercent?: number;
}


export interface TasteProfile {
  gamesAnalyzed: number;
  preferredGenres: Array<{ name: string; weight: number }>;
  preferredCategories: Array<{ name: string; weight: number }>;
  multiplayerPreference: "multiplayer" | "single-player" | "mixed" | "unknown";
  averageReviewPercent?: number;
  averagePriceMinor?: number;
  priceCurrency?: string;
  averageDiscountPercent?: number;
}
export interface GameRecommendation {
  game: GameRecord;
  score: number;
  confidence: "high" | "medium" | "low";
  reasons: string[];
}
