export function isPriceTargetReached(currentPriceMinor: number, targetPriceMinor: number): boolean {
  return Number.isFinite(currentPriceMinor) && Number.isFinite(targetPriceMinor)
    && currentPriceMinor >= 0 && targetPriceMinor >= 0
    && currentPriceMinor <= targetPriceMinor;
}

export function shouldNotifyPriceTarget(currentPriceMinor: number, targetPriceMinor: number, notifiedAt?: number): boolean {
  return !notifiedAt && isPriceTargetReached(currentPriceMinor, targetPriceMinor);
}
