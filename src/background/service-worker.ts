import type { PriceWatch } from "../types/steam";
import { shouldNotifyPriceTarget } from "../services/price-watch";
import { recordPriceHistory } from "../services/storage";

const ALARM_NAME = "steam-scout-price-watch";
const CHECK_INTERVAL_MINUTES = 360;

async function checkPriceWatches(): Promise<void> {
  const stored = await chrome.storage.local.get("steamScout.priceWatches");
  const watches = Array.isArray(stored["steamScout.priceWatches"])
    ? stored["steamScout.priceWatches"] as PriceWatch[]
    : [];

  for (const watch of watches) {
    try {
      const url = new URL("https://store.steampowered.com/api/appdetails");
      url.search = new URLSearchParams({ appids: String(watch.appid), cc: watch.country, l: "english" }).toString();
      const response = await fetch(url.toString(), { headers: { Accept: "application/json" } });
      if (!response.ok) continue;
      const payload = await response.json() as Record<string, { success: boolean; data?: { price_overview?: { final: number; currency: string }; name?: string } }>;
      const details = payload[String(watch.appid)];
      const price = details?.success ? details.data?.price_overview?.final : undefined;
      if (typeof price !== "number" || !Number.isFinite(price)) continue;

      await recordPriceHistory({ appid: watch.appid, name: details.data?.name || watch.name, country: watch.country, currency: details.data?.price_overview?.currency || watch.currency, priceMinor: price });
      const nextWatch: PriceWatch = { ...watch, name: details.data?.name || watch.name, currency: details.data?.price_overview?.currency || watch.currency, lastPriceMinor: price, lastCheckedAt: Date.now() };
      if (shouldNotifyPriceTarget(price, watch.targetPriceMinor, watch.notifiedAt)) {
        await chrome.notifications.create(`steam-scout-price-${watch.appid}-${watch.country}`, {
          type: "basic",
          iconUrl: chrome.runtime.getURL("icons/icon.svg"),
          title: "SteamScout price target reached",
          message: `${nextWatch.name} is now at or below your target price.`,
          priority: 1
        });
        nextWatch.notifiedAt = Date.now();
      } else if (price > watch.targetPriceMinor) {
        nextWatch.notifiedAt = undefined;
      }
      const latest = await chrome.storage.local.get("steamScout.priceWatches");
      const current = Array.isArray(latest["steamScout.priceWatches"]) ? latest["steamScout.priceWatches"] as PriceWatch[] : [];
      const updated = current.map(item => item.appid === watch.appid && item.country === watch.country ? nextWatch : item);
      await chrome.storage.local.set({ "steamScout.priceWatches": updated });
    } catch {
      // A failed Steam request is retried during the next scheduled check.
    }
  }
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create(ALARM_NAME, { delayInMinutes: 1, periodInMinutes: CHECK_INTERVAL_MINUTES });
});
chrome.runtime.onStartup.addListener(() => {
  chrome.alarms.create(ALARM_NAME, { periodInMinutes: CHECK_INTERVAL_MINUTES });
});
chrome.notifications.onClicked.addListener(notificationId => {
  const match = notificationId.match(/^steam-scout-price-(\d+)-/);
  if (match) void chrome.tabs.create({ url: `https://store.steampowered.com/app/${match[1]}/` });
});

chrome.alarms.onAlarm.addListener(alarm => {
  if (alarm.name === ALARM_NAME) void checkPriceWatches();
});
