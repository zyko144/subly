/**
 * Currency conversion using ECB rates from the free Frankfurter API, cached 24h.
 * Falls back to approximate static rates if the API is unreachable.
 */
const FALLBACK_EUR_RATES: Record<string, number> = {
  EUR: 1,
  USD: 1.08,
  GBP: 0.85,
  CHF: 0.95,
  CAD: 1.5,
  MAD: 10.8,
};

let cache: { rates: Record<string, number>; fetchedAt: number } | null = null;
const TTL = 24 * 60 * 60 * 1000;

async function getEurRates(): Promise<Record<string, number>> {
  if (cache && Date.now() - cache.fetchedAt < TTL) return cache.rates;
  try {
    const res = await fetch("https://api.frankfurter.app/latest?from=EUR", { signal: AbortSignal.timeout(3000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { rates: Record<string, number> };
    const rates = { ...FALLBACK_EUR_RATES, ...data.rates, EUR: 1 };
    cache = { rates, fetchedAt: Date.now() };
    return rates;
  } catch {
    return cache?.rates ?? FALLBACK_EUR_RATES;
  }
}

/** Returns a converter from any supported currency to `target`, in cents. */
export async function getConverter(target: string) {
  const rates = await getEurRates();
  return (amountCents: number, from: string) => {
    if (from === target) return amountCents;
    const fromRate = rates[from];
    const toRate = rates[target];
    if (!fromRate || !toRate) return amountCents;
    return Math.round((amountCents / fromRate) * toRate);
  };
}
