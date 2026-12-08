import { advanceBillingDate, type BillingCycle, type Category } from "@subly/shared";

/**
 * Finds subscriptions in bank debits. Pure (no I/O) so it is unit-tested directly.
 *
 * Two kinds of merchants:
 *  - known services (catalog): matched by their usual statement labels, accepted from 2 charges
 *    (or 1 recent charge, flagged as less certain);
 *  - anything else: grouped by a normalized label, accepted only from 3 regular charges under 150 €,
 *    so rent, loans or groceries don't show up as "subscriptions".
 */

export interface Debit {
  id: string;
  date: string; // YYYY-MM-DD (booking date)
  amountCents: number; // positive
  currency: string;
  label: string; // creditor name + remittance information
}

export interface DetectedSubscription {
  key: string; // stable merchant key: catalog slug, or "generic:<normalized label>"
  catalogSlug: string | null;
  name: string;
  category: Category;
  amountCents: number; // latest charge
  currency: string;
  billingCycle: BillingCycle;
  billingDay: number;
  lastChargeDate: string;
  nextBillingDate: string;
  chargeCount: number;
  confidence: "high" | "medium";
  lapsed: boolean; // the expected charge did not come: probably cancelled
}

/** Statement-label patterns for catalog services (slug → patterns, tested on the normalized label). */
export const MERCHANT_PATTERNS: Record<string, RegExp[]> = {
  netflix: [/\bnetflix\b/],
  spotify: [/\bspotify\b/],
  deezer: [/\bdeezer\b/],
  "disney-plus": [/\bdisney ?(plus|\+)\b/, /\bdisneyplus\b/],
  "amazon-prime": [/\bamazon prime\b/, /\bamzn prime\b/, /\bprime video\b/, /\bamazon\.fr\/prime\b/, /\bprime amazon\b/],
  "amazon-music": [/\bamazon music\b/, /\bamzn digital\b/],
  "canal-plus": [/\bcanal ?(plus|\+)\b/, /\bcanalplus\b/, /\bgroupe canal\b/],
  max: [/\bhbo ?max\b/, /^max\b/, /\bmax\.com\b/],
  "paramount-plus": [/\bparamount\b/],
  "apple-tv-plus": [/\bapple tv\b/],
  "apple-music": [/\bapple music\b/],
  icloud: [/\bicloud\b/, /\bapple\.com\/bill\b/],
  crunchyroll: [/\bcrunchyroll\b/],
  "youtube-premium": [/\byoutube\b/, /\bgoogle \*?youtube\b/],
  "google-one": [/\bgoogle one\b/, /\bgoogle \*?storage\b/],
  dazn: [/\bdazn\b/],
  free: [/\bfree telecom\b/, /\bfreebox\b/, /\bfree sas\b/, /^free\b(?! mobile)/],
  "free-mobile": [/\bfree mobile\b/],
  orange: [/\borange\b/],
  sosh: [/\bsosh\b/],
  sfr: [/\bsfr\b(?!.*red)/],
  "red-by-sfr": [/\bred by sfr\b/],
  "bouygues-telecom": [/\bbouygues\b/],
  "b-and-you": [/\bb ?& ?you\b/, /\bbandyou\b/],
  "basic-fit": [/\bbasic ?fit\b/],
  "fitness-park": [/\bfitness park\b/],
  "keep-cool": [/\bkeep ?cool\b/],
  strava: [/\bstrava\b/],
  dropbox: [/\bdropbox\b/],
  "microsoft-365": [/\bmicrosoft\b/, /\bmsft\b/, /\boffice 365\b/],
  "chatgpt-plus": [/\bopenai\b/, /\bchatgpt\b/],
  "claude-pro": [/\banthropic\b/, /\bclaude\.ai\b/],
  "adobe-cc": [/\badobe\b/],
  "canva-pro": [/\bcanva\b/],
  nordvpn: [/\bnordvpn\b/, /\bnord ?sec\b/],
  "xbox-game-pass": [/\bxbox\b/],
  "playstation-plus": [/\bplaystation\b/, /\bsony interactive\b/, /\bpsn\b/],
  "nintendo-switch-online": [/\bnintendo\b/],
  "le-monde": [/\ble monde\b/],
  "l-equipe": [/\bl ?equipe\b/],
};

export interface CatalogInfo {
  slug: string;
  name: string;
  category: Category;
}

const CYCLES: { cycle: BillingCycle; min: number; max: number; graceDays: number }[] = [
  { cycle: "weekly", min: 5, max: 9, graceDays: 4 },
  { cycle: "monthly", min: 25, max: 36, graceDays: 10 },
  { cycle: "quarterly", min: 80, max: 100, graceDays: 20 },
  { cycle: "yearly", min: 340, max: 390, graceDays: 30 },
];

const GENERIC_MAX_CENTS = 15_000;

const days = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

/** Lowercase, no accents, no card/SEPA noise, no numbers or dates. */
export function normalizeLabel(label: string): string {
  return label
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\b(prlv|prelevement|prel|sepa|sdd|cb|carte|paiement|par|achat|facture|fact|ech|echeance|ref|mandat|rum|ics|de|du|le|la|les|x{2,}\d*)\b/g, " ")
    .replace(/\b\d{1,2}[/.-]\d{1,2}([/.-]\d{2,4})?\b/g, " ")
    .replace(/[^a-z&+./ ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Light normalization for matching known merchants: lowercase, no accents, punctuation as spaces. */
const lightNormalize = (label: string) =>
  label
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9&+./ ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export function matchCatalog(label: string): string | null {
  const n = lightNormalize(label);
  // More specific patterns first (e.g. "free mobile" before "free", "red by sfr" before "sfr").
  const order = ["free-mobile", "red-by-sfr", "amazon-music", "apple-tv-plus", "apple-music", "google-one", "youtube-premium"];
  const slugs = [...order, ...Object.keys(MERCHANT_PATTERNS).filter((s) => !order.includes(s))];
  for (const slug of slugs) if (MERCHANT_PATTERNS[slug]!.some((re) => re.test(n))) return slug;
  return null;
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : Math.round((s[m - 1]! + s[m]!) / 2);
};

const titleCase = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

export function nextAfter(date: string, cycle: BillingCycle, billingDay: number, today: string): string {
  let next = advanceBillingDate(date, cycle, billingDay);
  let guard = 0;
  // An overdue charge stays "expected" through its grace period; after that it is lapsed (see below).
  while (days(next, today) > (CYCLES.find((c) => c.cycle === cycle)!.graceDays) && guard++ < 500) {
    next = advanceBillingDate(next, cycle, billingDay);
  }
  return next;
}

/** True when the charge expected after `lastChargeDate` is overdue by more than the grace period. */
export function isLapsed(lastChargeDate: string, cycle: BillingCycle, billingDay: number, today: string): boolean {
  const expected = advanceBillingDate(lastChargeDate, cycle, billingDay);
  const grace = CYCLES.find((c) => c.cycle === cycle)!.graceDays;
  return days(expected, today) > grace;
}

export function detectSubscriptions(params: {
  debits: Debit[];
  today: string;
  catalog: Map<string, CatalogInfo>;
  defaultCycles?: Map<string, BillingCycle>;
}): DetectedSubscription[] {
  const groups = new Map<string, Debit[]>();
  for (const d of params.debits) {
    if (d.amountCents <= 0) continue;
    const slug = matchCatalog(d.label);
    const key = slug ?? `generic:${normalizeLabel(d.label).split(" ").slice(0, 3).join(" ")}`;
    if (key === "generic:") continue;
    const list = groups.get(key) ?? [];
    list.push(d);
    groups.set(key, list);
  }

  const out: DetectedSubscription[] = [];
  for (const [key, list] of groups) {
    const slug = key.startsWith("generic:") ? null : key;
    // One charge per day at most (split payments, retries).
    const charges = [...new Map(list.sort((a, b) => a.date.localeCompare(b.date)).map((d) => [d.date, d])).values()];
    const last = charges.at(-1)!;
    const amounts = charges.map((c) => c.amountCents);

    let cycle: BillingCycle | null = null;
    let confidence: "high" | "medium" = "high";

    if (charges.length >= 2) {
      const gaps = charges.slice(1).map((c, i) => days(charges[i]!.date, c.date));
      const m = median(gaps);
      const match = CYCLES.find((c) => m >= c.min && m <= c.max);
      if (match) {
        const regular = gaps.filter((g) => g >= match.min && g <= match.max).length / gaps.length;
        if (regular >= 0.6) cycle = match.cycle;
      }
    }

    if (!slug) {
      // Generic merchants need strong evidence.
      if (!cycle || charges.length < 3 || last.amountCents > GENERIC_MAX_CENTS) continue;
      const med = median(amounts);
      if (amounts.some((a) => Math.abs(a - med) > med * 0.25)) continue;
    } else if (!cycle) {
      // Known service seen once (or irregularly): keep it only if recent, with its usual cycle.
      if (days(last.date, params.today) > 35) continue;
      cycle = params.defaultCycles?.get(slug) ?? "monthly";
      confidence = "medium";
    }

    const billingDay = Number(last.date.slice(8, 10));
    const info = slug ? params.catalog.get(slug) : undefined;
    const genericName = titleCase(key.slice("generic:".length));
    out.push({
      key,
      catalogSlug: slug,
      name: info?.name ?? (slug ? titleCase(slug.replace(/-/g, " ")) : genericName),
      category: info?.category ?? "other",
      amountCents: last.amountCents,
      currency: last.currency,
      billingCycle: cycle!,
      billingDay,
      lastChargeDate: last.date,
      nextBillingDate: nextAfter(last.date, cycle!, billingDay, params.today),
      chargeCount: charges.length,
      confidence,
      lapsed: isLapsed(last.date, cycle!, billingDay, params.today),
    });
  }
  return out.sort((a, b) => b.amountCents - a.amountCents);
}
