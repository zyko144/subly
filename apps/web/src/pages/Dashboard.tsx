import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import ServiceLogo from "../components/ServiceLogo";
import Spinner from "../components/Spinner";
import { daysUntil, formatDate, formatMoney } from "../lib/format";
import { useCatalogMap, useStats, useSubscriptions } from "../lib/queries";

const CATEGORY_COLORS = ["#8b5cf6", "#22d3ee", "#f472b6", "#facc15", "#34d399", "#fb923c", "#60a5fa", "#a3a3a3", "#e879f9"];

export default function Dashboard() {
  const { t } = useTranslation();
  const { data: stats, isLoading } = useStats();
  const { data: subs } = useSubscriptions();
  const { data: catalog } = useCatalogMap();

  if (isLoading || !stats) return <Spinner full />;

  if (stats.activeCount === 0) {
    return (
      <div className="flex min-h-[80vh] flex-col items-center justify-center px-8 text-center">
        <img src="/icon.svg" alt="" className="mb-6 h-20 w-20 opacity-80" />
        <p className="mb-6 text-white/70">{t("dashboard.empty")}</p>
        <Link to="/subscriptions/new" className="btn-primary max-w-xs">{t("dashboard.addFirst")}</Link>
      </div>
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

  return (
    <div className="space-y-6 px-5 pt-8">
      <section className="card bg-gradient-to-br from-accent/25 to-card p-6">
        <p className="text-5xl font-bold tracking-tight">{formatMoney(stats.monthlyCents, stats.currency)}</p>
        <p className="mt-1 text-white/60">{t("dashboard.perMonth")}</p>
        <div className="mt-5 flex justify-between text-sm text-white/70">
          <span>{t("dashboard.perYear", { amount: formatMoney(stats.yearlyCents, stats.currency) })}</span>
          <span>{t("dashboard.active", { count: stats.activeCount })}</span>
        </div>
      </section>

      <section className="card p-5">
        <h2 className="mb-4 font-semibold">{t("dashboard.byCategory")}</h2>
        <div className="mb-4 flex h-3 overflow-hidden rounded-full bg-line">
          {stats.byCategory.map((c, i) => (
            <div
              key={c.category}
              style={{ width: `${(c.monthlyCents / stats.monthlyCents) * 100}%`, backgroundColor: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }}
            />
          ))}
        </div>
        <ul className="space-y-2 text-sm">
          {stats.byCategory.map((c, i) => (
            <li key={c.category} className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-white/80">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }} />
                {t(`category.${c.category}`)}
              </span>
              <span className="tabular-nums text-white/70">{formatMoney(c.monthlyCents, stats.currency)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-3 px-1 font-semibold">{t("dashboard.upcoming")}</h2>
        {stats.upcoming.length === 0 ? (
          <p className="card p-5 text-sm text-white/60">{t("dashboard.none")}</p>
        ) : (
          <ul className="card divide-y divide-line">
            {stats.upcoming.map((u) => (
              <li key={u.id}>
                <Link to={`/subscriptions/${u.id}`} className="flex items-center gap-3 p-4">
                  <ServiceLogo name={u.name} src={logoFor(u.id)} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{u.name}</p>
                    <p className="text-sm text-white/50">
                      {formatDate(u.nextBillingDate)}
                      {u.trialEndsOn && <span className="ml-2 text-amber-300">· {t("dashboard.trialEnds")}</span>}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold tabular-nums">{formatMoney(u.amountCents, u.currency)}</p>
                    <p className={`text-xs ${daysUntil(u.nextBillingDate) <= 3 ? "text-amber-300" : "text-white/50"}`}>
                      {relative(u.nextBillingDate)}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
