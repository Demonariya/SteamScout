const MAX_RETRIES = 2;
const BASE_RETRY_DELAY_MS = 300;
const MAX_RETRY_DELAY_MS = 2_000;

export function isRetryableSteamStatus(status: number): boolean {
  return status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

/** Parse Retry-After seconds or HTTP-date, then cap all waits to protect UI latency. */
export function getSteamRetryDelayMs(retryAfter: string | null, attempt: number, now = Date.now()): number {
  const fallback = Math.min(MAX_RETRY_DELAY_MS, BASE_RETRY_DELAY_MS * 2 ** Math.max(0, attempt));
  if (!retryAfter) return fallback;
  const seconds = Number(retryAfter);
  const requested = Number.isFinite(seconds) && seconds >= 0
    ? seconds * 1_000
    : Math.max(0, Date.parse(retryAfter) - now);
  if (!Number.isFinite(requested)) return fallback;
  return Math.min(MAX_RETRY_DELAY_MS, requested);
}

export function getMaxSteamRetries(): number {
  return MAX_RETRIES;
}
