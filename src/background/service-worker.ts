chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create("steam-scout-maintenance", { periodInMinutes: 60 });
});
chrome.alarms.onAlarm.addListener(async alarm => {
  if (alarm.name !== "steam-scout-maintenance") return;
  // MV3 maintenance hook. Price checks will be scheduled per opted-in watch item.
  await chrome.storage.local.set({ "steamScout.lastMaintenance": Date.now() });
});
