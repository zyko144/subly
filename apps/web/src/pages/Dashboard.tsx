import { useTranslation } from "react-i18next";
import { Link, Navigate } from "react-router-dom";
import type { StatsSummary } from "@subly/shared";
import { AreaChart, CATEGORY_COLORS, Donut } from "../components/Charts";
import Icon from "../components/Icon";
import Logo from "../components/Logo";
import ServiceLogo from "../components/ServiceLogo";
import Spinner from "../components/Spinner";
import { daysUntil, formatMoney, formatMonth } from "../lib/format";
import { isOnboarded } from "../lib/onboarding";
import { useCatalogMap, useHistory, useMe, useStats, useSubscriptions } from "../lib/queries";

/** Top 3 categories + "others", as shares of the monthly total. */
function categorySlices(stats: StatsSummary, othersLabel: string, label: (c: string) => string) {
  const top = stats.byCategory.slice(0, 3).map((c) => ({ name: label(c.category), cents: c.monthlyCents }));
  const rest = stats.byCategory.slice(3).reduce((a, c) => a + c.monthlyCents, 0);
  return rest > 0 ? [...top, { name: othersLabel, cents: rest }] : top;
}

export function MonthChange({ months }: { months: { monthlyCents: number }[] }) {
  const [prev, cur] = months.slice(-2);
  if (!prev || !cur || prev.monthlyCents === 0 || prev.monthlyCents === cur.monthlyCents) return null;
  const pct = Math.round(((cur.monthlyCents - prev.monthlyCents) / prev.monthlyCents) * 100);
  const down = pct < 0;
  return (
    <span className={`inline-flex items-center gap-0.5 text-sm font-medium ${down ? "text-good" : "text-red-400"}`}>
      <Icon name={down ? "arrowDown" : "arrowUp"} className="h-4 w-4" strokeWidth={2.2} />
      {down ? "" : "+"}
      {pct}%
    </span>
  );
}

export default function Dashboard() {
  const { t } = useTranslation();
  const { data: me } = useMe();
  const { data: stats, isLoading } = useStats();
  const { data: history } = useHistory();
  const { data: subs } = useSubscriptions();
  const { data: catalog } = useCatalogMap();

  if (isLoading || !stats) return <Spinner full />;
  if (stats.activeCount === 0 && !isOnboarded()) return <Navigate to="/onboarding" replace />;

  const header = (
    <header className="flex items-center justify-between px-5 pt-6">
      <Logo size={30} word />
      <Link to="/settings" className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-raised text-sm font-semibold uppercase" aria-label={t("nav.settings")}>
        {me?.email.charAt(0) ?? <Icon name="user" />}
      </Link>
    </header>
  );

  if (stats.activeCount === 0) {
    return (
      <>
        {header}
        <div className="flex min-h-[70vh] flex-col items-center justify-center px-8 text-center">
          <Logo size={72} />
          <p className="mb-8 mt-6 text-white/75">{t("dashboard.empty")}</p>
          <Link to="/subscriptions/new" className="btn-primary max-w-xs">{t("dashboard.addFirst")}</Link>
        </div>
      </>
    );
  }

  const logoFor = (id: string) => {
    const catalogId = subs?.find((s) => s.id === id)?.catalogId;
    return catalogId ? catalog?.get(catalogId)?.logoUrl : null;
  };
  const relative = (iso: string) => {
    const d = daysUntil(iso);
    return d <= 0 ? t("dashboard.today") : d === 1 ? t("dashboard.tomorrow") : t("dashboard.inDays", { count: d });
  };
  const slices = categorySlices(stats, t("dashboard.others"), (c) => t(`category.${c}`));
  const total = slices.reduce((a, s) => a + s.cents, 0) || 1;
  const months = history?.months ?? [];

  return (
    <div className="space-y-5 pb-4">
      {header}

      <section className="card mx-5 p-5">
        <p className="text-muted">{t("dashboard.monthlyTotal")}</p>
        <div className="mt-1 flex items-baseline gap-3">
          <p className="text-[44px] font-bold leading-none tracking-tight tabular-nums">{formatMoney(stats.monthlyCents, stats.currency)}</p>
          <MonthChange months={months} />
        </div>
        <p className="mt-2 text-white/75">{t("dashboard.yearlyTotal", { amount: formatMoney(stats.yearlyCents, stats.currency) })}</p>
        {months.length > 1 && (
          <div className="mt-4">
            <AreaChart values={months.map((m) => m.monthlyCents)} labels={months.map((m) => formatMonth(m.month))} />
          </div>
        )}
      </section>

      <section className="px-5">
        <h2 className="mb-3 text-lg font-semibold">{t("dashboard.byCategory")}</h2>
        <div className="card flex items-center gap-6 p-5">
          <Donut values={slices.map((s) => s.cents)} />
          <ul className="flex-1 space-y-3 text-sm">
            {slices.map((s, i) => (
              <li key={s.name} className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2.5 text-white/85">
                  <span className="h-3 w-3 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[i] }} />
                  {s.name}
                </span>
                <span className="tabular-nums text-white/85">{Math.round((s.cents / total) * 100)}%</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="px-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{t("dashboard.upcoming")}</h2>
          <Link to="/subscriptions" className="flex items-center gap-1 text-sm text-accent-soft">
            {t("common.seeAll")} <Icon name="arrowRight" className="h-4 w-4" />
          </Link>
        </div>
        {stats.upcoming.length === 0 ? (
          <p className="card p-5 text-sm text-muted">{t("dashboard.none")}</p>
        ) : (
          <ul className="card divide-y divide-line">
            {stats.upcoming.slice(0, 5).map((u) => (
              <li key={u.id}>
                <Link to={`/subscriptions/${u.id}`} className="flex items-center gap-3 px-4 py-3">
                  <ServiceLogo name={u.name} src={logoFor(u.id)} size={40} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{u.name}</p>
                    <p className={`flex items-center gap-1 text-xs ${daysUntil(u.nextBillingDate) <= 3 ? "text-amber-300" : "text-muted"}`}>
                      <Icon name="calendar" className="h-3.5 w-3.5" />
                      {relative(u.nextBillingDate)}
                      {u.trialEndsOn && <span className="ml-1 text-amber-300">· {t("dashboard.trialEnds")}</span>}
                    </p>
                  </div>
                  <span className="font-semibold tabular-nums">{formatMoney(u.amountCents, u.currency)}</span>
                  <Icon name="chevron" className="h-4 w-4 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
