import type { PriceHistoryRecord } from "../types/steam";

export interface PriceInsight {
  latest: number;
  lowest: number;
  highest: number;
  average: number;
  samples: number;
  changePercent: number;
  signal: "record-low" | "below-average" | "at-average" | "above-average" | "insufficient-data";
}

export function getPriceInsight(record: PriceHistoryRecord): PriceInsight | null {
  const values = record.points
    .filter(point => Number.isFinite(point.priceMinor) && point.priceMinor >= 0)
    .sort((a, b) => a.timestamp - b.timestamp);
  if (values.length === 0) return null;
  const prices = values.map(point => point.priceMinor);
  const latest = prices[prices.length - 1];
  const lowest = Math.min(...prices);
  const highest = Math.max(...prices);
  const average = prices.reduce((sum, price) => sum + price, 0) / prices.length;
  const first = prices[0];
  const changePercent = first > 0 ? ((latest - first) / first) * 100 : 0;
  let signal: PriceInsight["signal"] = "insufficient-data";
  if (values.length >= 2) {
    if (latest === lowest) signal = "record-low";
    else if (latest < average) signal = "below-average";
    else if (latest > average) signal = "above-average";
    else signal = "at-average";
  }
  return { latest, lowest, highest, average, samples: values.length, changePercent, signal };
}
