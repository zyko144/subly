import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import Icon from "../components/Icon";
import PageHeader from "../components/PageHeader";
import { ApiRequestError } from "../lib/api";
import { formatLongDate, formatMoney } from "../lib/format";
import { keys, useBillingConfig, useBillingPortal, useCheckout, useMe } from "../lib/queries";

// Display prices; the amount actually charged comes from the Stripe prices configured on the server.
const PRICE_MONTH_CENTS = 299;
const PRICE_YEAR_CENTS = 1999;
const YEARLY_SAVING_PCT = Math.round((1 - PRICE_YEAR_CENTS / (PRICE_MONTH_CENTS * 12)) * 100);

export default function Premium() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const { data: me } = useMe();
  const { data: billing } = useBillingConfig();
  const checkout = useCheckout();
  const portal = useBillingPortal();
  const [plan, setPlan] = useState<"monthly" | "yearly">("yearly");
  const justPaid = params.get("success") === "1";
  const premium = me?.plan === "premium";

  // Back from Stripe: the webhook may land a few seconds after the redirect, so poll the profile briefly.
  useEffect(() => {
    if (!justPaid || premium) return;
    let tries = 0;
    const id = window.setInterval(() => {
      tries++;
      void qc.invalidateQueries({ queryKey: keys.me });
      if (tries >= 15) window.clearInterval(id);
    }, 2000);
    return () => window.clearInterval(id);
  }, [justPaid, premium, qc]);

  useEffect(() => {
    if (justPaid && premium) {
      const timer = window.setTimeout(() => setParams({}, { replace: true }), 4000);
      return () => window.clearTimeout(timer);
    }
  }, [justPaid, premium, setParams]);

  const features = ["f1", "f2", "f3", "f4"] as const;
  const error = checkout.error ?? portal.error;
  const errorText = error ? t(`errors.${error instanceof ApiRequestError ? error.code : "generic"}`, { defaultValue: t("errors.generic") }) : null;

  return (
    <div className="mx-auto max-w-lg pb-10">
      <PageHeader />
      <div className="px-5 pt-4">
        <section className="card relative overflow-hidden px-6 pb-8 pt-10 text-center">
          <div className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-48 w-48 rounded-full bg-accent/30 blur-3xl" />
          <Icon name="crown" className="relative mx-auto h-16 w-16 text-accent-soft" strokeWidth={1.4} />

          {premium ? (
            <>
              <h1 className="mt-4 text-3xl font-bold tracking-tight">{justPaid ? t("premium.welcome") : t("premium.activeTitle")}</h1>
              <p className="mx-auto mt-2 max-w-xs text-white/75">{t("premium.activeSubtitle")}</p>
              {me?.premiumUntil && (
                <p className={`mt-5 text-sm ${me.cancelAtPeriodEnd ? "text-amber-300" : "text-muted"}`}>
                  {me.cancelAtPeriodEnd
                    ? t("premium.endsOn", { date: formatLongDate(me.premiumUntil.slice(0, 10)) })
                    : t("premium.renews", { date: formatLongDate(me.premiumUntil.slice(0, 10)) })}
                </p>
              )}
              <ul className="mx-auto mt-6 inline-block space-y-3 text-left">
                {features.map((f) => (
                  <li key={f} className="flex items-center gap-3">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-good/20 text-good">
                      <Icon name="check" className="h-4 w-4" strokeWidth={3} />
                    </span>
                    {t(`premium.${f}`)}
                  </li>
                ))}
              </ul>
              <button className="btn-ghost mt-8" onClick={() => portal.mutate()} disabled={portal.isPending}>
                {t("premium.manage")}
              </button>
              <p className="mt-2 text-xs text-muted">{t("premium.manageHint")}</p>
            </>
          ) : justPaid ? (
            <>
              <h1 className="mt-4 text-2xl font-bold">{t("premium.confirming")}</h1>
              <div className="mx-auto mt-6 h-8 w-8 animate-spin rounded-full border-2 border-line border-t-accent" />
            </>
          ) : (
            <>
              <h1 className="mt-4 text-3xl font-bold tracking-tight">{t("premium.title")}</h1>
              <p className="mx-auto mt-2 max-w-xs text-white/75">{t("premium.subtitle")}</p>
              <ul className="mx-auto mt-7 inline-block space-y-3 text-left">
                {features.map((f) => (
                  <li key={f} className="flex items-center gap-3">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent">
                      <Icon name="check" className="h-4 w-4" strokeWidth={3} />
                    </span>
                    {t(`premium.${f}`)}
                  </li>
                ))}
              </ul>

              <div className="mt-8 grid grid-cols-2 gap-3 text-left" role="radiogroup">
                {(["monthly", "yearly"] as const).map((i) => {
                  const on = plan === i;
                  return (
                    <button
                      key={i}
                      role="radio"
                      aria-checked={on}
                      onClick={() => setPlan(i)}
                      className={`relative rounded-2xl border p-4 transition ${on ? "border-accent bg-accent/10" : "border-line bg-raised"}`}
                    >
                      {i === "yearly" && (
                        <span className="absolute -top-2.5 right-3 rounded-full bg-good px-2 py-0.5 text-[11px] font-bold text-ink">
                          {t("premium.save", { pct: YEARLY_SAVING_PCT })}
                        </span>
                      )}
                      <span className="block text-sm text-muted">{t(`premium.${i}`)}</span>
                      <span className="mt-1 block text-xl font-bold">
                        {formatMoney(i === "monthly" ? PRICE_MONTH_CENTS : PRICE_YEAR_CENTS, "EUR")}{" "}
                        <span className="text-sm font-normal text-muted">{i === "monthly" ? t("common.perMonthShort") : t("common.perYearShort")}</span>
                      </span>
                      {i === "yearly" && (
                        <span className="block text-xs text-muted">
                          {t("premium.yearlyEquivalent", { price: formatMoney(Math.round(PRICE_YEAR_CENTS / 12), "EUR") })}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <button className="btn-primary mt-6" onClick={() => checkout.mutate(plan)} disabled={checkout.isPending || billing?.enabled === false}>
                {t("premium.cta")}
              </button>
              <p className="mt-3 text-xs text-muted">{billing?.enabled === false ? t("premium.disabled") : t("premium.secure")}</p>
              <p className="mt-2 text-xs text-muted">
                <Trans i18nKey="premium.terms" components={{ cgv: <Link to="/legal/cgv" className="text-accent-soft underline" /> }} />
              </p>
            </>
          )}
          {errorText && <p className="mt-4 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">{errorText}</p>}
        </section>
      </div>
    </div>
  );
}
