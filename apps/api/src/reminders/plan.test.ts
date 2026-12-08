import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildMessage } from "./messages.js";
import { localNow, planReminders, reminderKey, type PlanSubscription } from "./plan.js";

const base: PlanSubscription = {
  id: "s1",
  name: "Netflix",
  amountCents: 1399,
  currency: "EUR",
  billingCycle: "monthly",
  billingDay: 12,
  nextBillingDate: "2026-12-12",
  trialEndsOn: null,
  remindDaysBefore: 3,
};

// 2026-12-09 10:00 in Paris (UTC+1) = 09:00 UTC
const PARIS_10AM = new Date("2026-12-09T09:00:00Z");

describe("localNow", () => {
  it("returns the date and hour in the user's timezone", () => {
    assert.deepEqual(localNow(new Date("2026-12-31T23:30:00Z"), "Europe/Paris"), { date: "2027-01-01", hour: 0 });
    assert.deepEqual(localNow(new Date("2026-12-31T23:30:00Z"), "America/New_York"), { date: "2026-12-31", hour: 18 });
  });
  it("falls back to UTC on an invalid timezone", () => {
    assert.equal(localNow(PARIS_10AM, "Not/AZone").hour, 9);
  });
});

describe("planReminders", () => {
  it("reminds when the charge is within the reminder window", () => {
    const plan = planReminders({ now: PARIS_10AM, timeZone: "Europe/Paris", subscriptions: [base], alreadySent: new Set() });
    assert.deepEqual(plan.reminders, [{ subscriptionId: "s1", kind: "billing", date: "2026-12-12", daysLeft: 3 }]);
    assert.deepEqual(plan.advances, []);
  });

  it("does not remind too early", () => {
    const plan = planReminders({
      now: PARIS_10AM,
      timeZone: "Europe/Paris",
      subscriptions: [{ ...base, nextBillingDate: "2026-12-20" }],
      alreadySent: new Set(),
    });
    assert.equal(plan.reminders.length, 0);
  });

  it("never sends twice for the same billing date", () => {
    const sent = new Set([reminderKey({ subscriptionId: "s1", kind: "billing", date: "2026-12-12" })]);
    const plan = planReminders({ now: PARIS_10AM, timeZone: "Europe/Paris", subscriptions: [base], alreadySent: sent });
    assert.equal(plan.reminders.length, 0);
  });

  it("waits for 9:00 local time, per timezone", () => {
    const early = new Date("2026-12-09T06:00:00Z"); // 07:00 in Paris, 01:00 in New York
    assert.equal(planReminders({ now: early, timeZone: "Europe/Paris", subscriptions: [base], alreadySent: new Set() }).reminders.length, 0);
    const later = new Date("2026-12-09T14:00:00Z"); // 09:00 in New York
    assert.equal(planReminders({ now: later, timeZone: "America/New_York", subscriptions: [base], alreadySent: new Set() }).reminders.length, 1);
  });

  it("rolls past billing dates forward, keeping the original day", () => {
    const plan = planReminders({
      now: PARIS_10AM,
      timeZone: "Europe/Paris",
      subscriptions: [{ ...base, billingDay: 31, nextBillingDate: "2026-09-30" }],
      alreadySent: new Set(),
    });
    // Sept 30 → Oct 31 → Nov 30 → Dec 31
    assert.deepEqual(plan.advances, [{ id: "s1", nextBillingDate: "2026-12-31" }]);
    assert.equal(plan.reminders.length, 0);
  });

  it("advances even outside the send window", () => {
    const night = new Date("2026-12-09T02:00:00Z");
    const plan = planReminders({
      now: night,
      timeZone: "Europe/Paris",
      subscriptions: [{ ...base, nextBillingDate: "2026-12-08" }],
      alreadySent: new Set(),
    });
    assert.deepEqual(plan.advances, [{ id: "s1", nextBillingDate: "2027-01-12" }]);
  });

  it("alerts before a free trial ends, at least 2 days ahead", () => {
    const plan = planReminders({
      now: PARIS_10AM,
      timeZone: "Europe/Paris",
      subscriptions: [{ ...base, remindDaysBefore: 0, nextBillingDate: "2027-01-11", trialEndsOn: "2026-12-11" }],
      alreadySent: new Set(),
    });
    assert.deepEqual(plan.reminders, [{ subscriptionId: "s1", kind: "trial_end", date: "2026-12-11", daysLeft: 2 }]);
  });

  it("reminds on the day itself when the window is 0", () => {
    const plan = planReminders({
      now: PARIS_10AM,
      timeZone: "Europe/Paris",
      subscriptions: [{ ...base, remindDaysBefore: 0, nextBillingDate: "2026-12-09" }],
      alreadySent: new Set(),
    });
    assert.equal(plan.reminders[0]?.daysLeft, 0);
  });
});

describe("buildMessage", () => {
  it("writes the French billing reminder like the mockup", () => {
    const m = buildMessage({ locale: "fr", kind: "billing", subscriptionId: "s1", name: "Netflix", amountCents: 1399, currency: "EUR", daysLeft: 3 });
    assert.equal(m.title, "Netflix arrive bientôt !");
    assert.equal(m.body.replace(/ | /g, " "), "Votre prélèvement de 13,99 € aura lieu dans 3 jours.");
    assert.equal(m.url, "/subscriptions/s1");
  });
  it("speaks English for English users", () => {
    const m = buildMessage({ locale: "en", kind: "trial_end", subscriptionId: "s1", name: "Max", amountCents: 999, currency: "EUR", daysLeft: 1 });
    assert.equal(m.title, "Max: free trial ends tomorrow");
  });
});
