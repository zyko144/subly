import { useTranslation } from "react-i18next";
import { toMonthlyCents, type BillingCycle } from "@subly/shared";
import { BarChart, CATEGORY_COLORS } from "../components/Charts";
import ServiceLogo from "../components/ServiceLogo";
import Spinner from "../components/Spinner";
import { formatMoney, formatMonth } from "../lib/format";
import { useCatalogMap, useHistory, useStats, useSubscriptions } from "../lib/queries";
import { MonthChange } from "./Dashboard";

export default function Stats() {
  const { t } = useTranslation();
  const { data: stats, isLoading } = useStats();
  const { data: history } = useHistory();
  const { data: subs } = useSubscriptions();
  const { data: catalog } = useCatalogMap();

  if (isLoading || !stats) return <Spinner full />;

  const cur = stats.currency;
  const compact = (cents: number) =>
    new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(cents / 100);
  const months = history?.months ?? [];
  const active = (subs ?? []).filter((s) => s.status === "active");
  // Ranked by monthly equivalent, in each subscription's own currency (good enough for ranking).
  const expensive = [...active]
    .sort((a, b) => toMonthlyCents(b.amountCents, b.billingCycle as BillingCycle) - toMonthlyCents(a.amountCents, a.billingCycle as BillingCycle))
    .slice(0, 3);
  const maxCat = Math.max(...stats.byCategory.map((c) => c.monthlyCents), 1);

  return (
    <div className="space-y-5 px-5 pb-4 pt-6">
      <h1 className="page-title">{t("stats.title")}</h1>

      <section className="card p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold">{t("stats.evolution")}</h2>
          <span className="flex items-center gap-1.5 text-xs text-muted">
            <MonthChange months={months} /> {t("stats.vsLastMonth")}
          </span>
        </div>
        {months.length > 0 && (
          <BarChart values={months.map((m) => m.monthlyCents)} labels={months.map((m) => formatMonth(m.month))} format={compact} />
        )}
      </section>

      <div className="grid grid-cols-2 gap-3">
        <section className="card p-4">
          <p className="text-xs text-muted">{t("stats.yearly")}</p>
          <p className="mt-1 text-xl font-bold tabular-nums">{formatMoney(stats.yearlyCents, cur)}</p>
          <p className="mt-1 text-xs text-muted">{t("stats.perDay", { amount: formatMoney(Math.round(stats.yearlyCents / 365), cur) })}</p>
        </section>
        <section className="card p-4">
          <p className="text-xs text-muted">{t("stats.average")}</p>
          <p className="mt-1 text-xl font-bold tabular-nums">
            {formatMoney(Math.round(stats.monthlyCents / Math.max(stats.activeCount, 1)), cur)}
          </p>
          <p className="mt-1 text-xs text-muted">{t("common.perMonthShort")}</p>
        </section>
      </div>

      <section className="card p-5">
        <h2 className="mb-4 font-semibold">{t("dashboard.byCategory")}</h2>
        <ul className="space-y-3.5">
          {stats.byCategory.map((c, i) => (
            <li key={c.category}>
              <div className="mb-1.5 flex justify-between text-sm">
                <span className="text-white/85">{t(`category.${c.category}`)}</span>
                <span className="tabular-nums text-white/85">{formatMoney(c.monthlyCents, cur)}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-raised">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${(c.monthlyCents / maxCat) * 100}%`, backgroundColor: CATEGORY_COLORS[Math.min(i, CATEGORY_COLORS.length - 1)] }}
                />
              </div>
            </li>
          ))}
        </ul>
      </section>

      {expensive.length > 0 && (
        <section className="card p-5">
          <h2 className="mb-3 font-semibold">{t("stats.mostExpensive")}</h2>
          <ol className="divide-y divide-line">
            {expensive.map((s, i) => (
              <li key={s.id} className="flex items-center gap-3 py-3">
                <span className="w-4 text-sm text-muted">{i + 1}</span>
                <ServiceLogo name={s.name} src={s.catalogId ? catalog?.get(s.catalogId)?.logoUrl : null} size={36} />
                <span className="flex-1 truncate">{s.name}</span>
                <span className="font-semibold tabular-nums">{formatMoney(s.amountCents, s.currency)}</span>
                <span className="w-12 text-xs text-muted">{t(`cycleShort.${s.billingCycle}`)}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
