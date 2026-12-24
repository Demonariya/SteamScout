const ZERO_DECIMAL_CURRENCIES = new Set(["JPY", "KRW", "CLP", "VND"]);

export function currencyScale(currency: string): number {
  return ZERO_DECIMAL_CURRENCIES.has(currency.toUpperCase()) ? 1 : 100;
}

export function minorToMajor(amount: number, currency: string): number {
  return amount / currencyScale(currency);
}

export function majorToMinor(amount: number, currency: string): number {
  return Math.round(amount * currencyScale(currency));
}

export function formatMajorAmount(amount: number, currency: string): string {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    minimumFractionDigits: ZERO_DECIMAL_CURRENCIES.has(currency.toUpperCase()) ? 0 : 2,
    maximumFractionDigits: ZERO_DECIMAL_CURRENCIES.has(currency.toUpperCase()) ? 0 : 2,
  }).format(amount);
}
