import type { PriceHistoryRecord } from "../types/steam";

export interface PriceForecast {
  appid: number;
  name: string;
  country: string;
  currency: string;
  latestPrice: number;
  observedLow: number;
  observedAverage: number;
  samples: number;
  daysObserved: number;
  estimatedPriceDropChance: number | null;
  confidence: "high" | "medium" | "low";
  recommendation: "buy-now" | "wait" | "neutral" | "insufficient-data";
  reasons: string[];
}

/**
 * A transparent heuristic over locally observed snapshots. This is not a
 * market model: snapshots are collected by Price Watch, not Steam-wide history.
 */
export function forecastPrice(record: PriceHistoryRecord): PriceForecast | null {
  const points = record.points
    .filter(point => Number.isFinite(point.timestamp) && Number.isFinite(point.priceMinor) && point.priceMinor >= 0)
    .sort((a, b) => a.timestamp - b.timestamp);
  if (!points.length) return null;

  const prices = points.map(point => point.priceMinor);
  const latestPrice = prices[prices.length - 1];
  const observedLow = Math.min(...prices);
  const observedAverage = prices.reduce((sum, price) => sum + price, 0) / prices.length;
  const daysObserved = Math.max(0, (points[points.length - 1].timestamp - points[0].timestamp) / 86_400_000);
  const decreases = points.slice(1).filter((point, index) => point.priceMinor < points[index].priceMinor).length;
  const transitions = Math.max(0, points.length - 1);
  const enoughData = points.length >= 5 && daysObserved >= 14 && transitions > 0;
  const dropRate = transitions ? decreases / transitions : 0;
  const premiumToLow = observedLow > 0 ? (latestPrice - observedLow) / observedLow : 0;
  const premiumToAverage = observedAverage > 0 ? (latestPrice - observedAverage) / observedAverage : 0;

  let estimatedPriceDropChance: number | null = null;
  if (enoughData) {
    const premiumSignal = Math.max(0, Math.min(1, premiumToLow / 0.5));
    estimatedPriceDropChance = Math.round(Math.max(5, Math.min(85, (dropRate * 55 + premiumSignal * 30 + (premiumToAverage > 0.08 ? 10 : 0)) * 100 / 95)));
  }

  const confidence: PriceForecast["confidence"] =
    points.length >= 20 && daysObserved >= 60 ? "high" :
    points.length >= 10 && daysObserved >= 30 ? "medium" : "low";
  const reasons: string[] = [
    `Based on ${points.length} locally recorded snapshots across ${Math.floor(daysObserved)} days.`,
    `Observed low: ${observedLow} ${record.currency}; observed average: ${Math.round(observedAverage)} ${record.currency}.`
  ];
  if (latestPrice === observedLow) reasons.push("Current snapshot matches the lowest price recorded by SteamScout.");
  else if (premiumToAverage >= 0.08) reasons.push("Current snapshot is at least 8% above the observed local average.");
  if (decreases > 0) reasons.push(`${decreases} of ${transitions} consecutive observations recorded a price decrease.`);

  let recommendation: PriceForecast["recommendation"] = "insufficient-data";
  if (enoughData) {
    if (latestPrice <= observedLow * 1.03 || latestPrice <= observedAverage * 0.9) recommendation = "buy-now";
    else if ((estimatedPriceDropChance ?? 0) >= 45 && premiumToAverage >= 0.05) recommendation = "wait";
    else recommendation = "neutral";
  }

  return {
    appid: record.appid, name: record.name, country: record.country, currency: record.currency,
    latestPrice, observedLow, observedAverage, samples: points.length, daysObserved,
    estimatedPriceDropChance, confidence, recommendation, reasons
  };
}

export function rankPriceForecasts(records: PriceHistoryRecord[], country: string): PriceForecast[] {
  return records
    .filter(record => record.country === country)
    .map(forecastPrice)
    .filter((item): item is PriceForecast => item !== null)
    .sort((a, b) => {
      const aChance = a.estimatedPriceDropChance ?? -1;
      const bChance = b.estimatedPriceDropChance ?? -1;
      return bChance - aChance || a.name.localeCompare(b.name);
    });
}
