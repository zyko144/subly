import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { detectSubscriptions, isLapsed, matchCatalog, type CatalogInfo, type Debit } from "./detect.js";

const catalog = new Map<string, CatalogInfo>([
  ["netflix", { slug: "netflix", name: "Netflix", category: "streaming" }],
  ["spotify", { slug: "spotify", name: "Spotify", category: "music" }],
  ["free-mobile", { slug: "free-mobile", name: "Free Mobile", category: "telecom" }],
  ["basic-fit", { slug: "basic-fit", name: "Basic-Fit", category: "sport" }],
]);
let n = 0;
const d = (date: string, euros: number, label: string): Debit => ({
  id: `t${n++}`,
  date,
  amountCents: Math.round(euros * 100),
  currency: "EUR",
  label,
});
const TODAY = "2026-12-09";

describe("matchCatalog", () => {
  it("recognizes usual statement labels", () => {
    assert.equal(matchCatalog("PRLV SEPA NETFLIX.COM 866-579-7172"), "netflix");
    assert.equal(matchCatalog("CB SPOTIFY P1A2B3C4 STOCKHOLM 05/12"), "spotify");
    assert.equal(matchCatalog("PRLV SEPA FREE MOBILE FM-12345"), "free-mobile");
    assert.equal(matchCatalog("Basic-Fit France"), "basic-fit");
    assert.equal(matchCatalog("CARREFOUR MARKET"), null);
  });
});

describe("detectSubscriptions", () => {
  it("finds a monthly service from its charges, with amount and next date", () => {
    const debits = [
      d("2026-09-12", 13.49, "NETFLIX.COM"),
      d("2026-10-12", 13.49, "NETFLIX.COM"),
      d("2026-11-12", 14.99, "NETFLIX.COM"),
      d("2026-12-01", 54.2, "CARREFOUR MARKET"),
    ];
    const [netflix, ...rest] = detectSubscriptions({ debits, today: TODAY, catalog });
    assert.equal(rest.length, 0, "groceries are not a subscription");
    assert.equal(netflix!.key, "netflix");
    assert.equal(netflix!.billingCycle, "monthly");
    assert.equal(netflix!.amountCents, 1499, "latest price wins");
    assert.equal(netflix!.nextBillingDate, "2026-12-12");
    assert.equal(netflix!.confidence, "high");
    assert.equal(netflix!.lapsed, false);
  });

  it("flags a service whose charge stopped as lapsed (cancelled)", () => {
    const debits = [d("2026-07-05", 9.99, "SPOTIFY"), d("2026-08-05", 9.99, "SPOTIFY"), d("2026-09-05", 9.99, "SPOTIFY")];
    const [spotify] = detectSubscriptions({ debits, today: TODAY, catalog });
    assert.equal(spotify!.lapsed, true);
  });

  it("keeps a single recent charge of a known service, as less certain", () => {
    const [bf] = detectSubscriptions({ debits: [d("2026-11-28", 24.99, "BASIC FIT")], today: TODAY, catalog });
    assert.equal(bf!.confidence, "medium");
    assert.equal(bf!.nextBillingDate, "2026-12-28");
  });

  it("detects unknown merchants only with 3 regular, small, stable charges", () => {
    const gym = [d("2026-09-03", 19.9, "SALLE ESCALADE ARKOSE"), d("2026-10-03", 19.9, "SALLE ESCALADE ARKOSE"), d("2026-11-03", 19.9, "SALLE ESCALADE ARKOSE")];
    const rent = [d("2026-09-01", 850, "LOYER SCI DUPONT"), d("2026-10-01", 850, "LOYER SCI DUPONT"), d("2026-11-01", 850, "LOYER SCI DUPONT")];
    const twice = [d("2026-10-20", 5, "BOULANGERIE"), d("2026-11-20", 5, "BOULANGERIE")];
    const found = detectSubscriptions({ debits: [...gym, ...rent, ...twice], today: TODAY, catalog });
    assert.deepEqual(found.map((f) => f.name), ["Salle Escalade Arkose"]);
  });

  it("recognizes yearly charges", () => {
    const debits = [d("2024-12-20", 59.99, "STRAVA"), d("2025-12-20", 59.99, "STRAVA")];
    const cat = new Map(catalog).set("strava", { slug: "strava", name: "Strava", category: "sport" });
    const [s] = detectSubscriptions({ debits, today: TODAY, catalog: cat });
    assert.equal(s!.billingCycle, "yearly");
    assert.equal(s!.nextBillingDate, "2026-12-20");
  });
});

describe("isLapsed", () => {
  it("allows a grace period before calling it cancelled", () => {
    assert.equal(isLapsed("2026-11-05", "monthly", 5, "2026-12-09"), false); // expected Dec 5, 4 days late
    assert.equal(isLapsed("2026-10-05", "monthly", 5, "2026-12-09"), true); // expected Nov 5, a month late
  });
});
