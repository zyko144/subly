import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import type { Subscription } from "@subly/shared";
import Icon from "../components/Icon";
import ServiceLogo from "../components/ServiceLogo";
import Spinner from "../components/Spinner";
import { formatLongDate, formatMoney, isOnTrial } from "../lib/format";
import { useCatalogMap, useSubscriptions } from "../lib/queries";

const FILTERS = ["all", "active", "trial", "paused", "cancelled"] as const;
type Filter = (typeof FILTERS)[number];

const matches = (s: Subscription, f: Filter) =>
  f === "all" ||
  (f === "trial" ? s.status === "active" && isOnTrial(s.trialEndsOn) : f === "active" ? s.status === "active" : s.status === f);

function StatusBadge({ s }: { s: Subscription }) {
  const { t } = useTranslation();
  if (s.status === "cancelled" && s.cancelDetectedAt)
    return <span className="rounded-md bg-red-500/15 px-2 py-0.5 text-xs font-medium text-red-300">{t("subs.cancelDetected")}</span>;
  if (s.status === "active" && isOnTrial(s.trialEndsOn))
    return <span className="rounded-md bg-amber-400/15 px-2 py-0.5 text-xs font-medium text-amber-300">{t("status.trial")}</span>;
  if (s.status === "active") return <span className="badge-good">{t("status.active")}</span>;
  return <span className="rounded-md bg-white/10 px-2 py-0.5 text-xs font-medium text-muted">{t(`status.${s.status}`)}</span>;
}

export default function Subscriptions() {
  const { t } = useTranslation();
  const { data: subs, isLoading } = useSubscriptions();
  const { data: catalog } = useCatalogMap();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const filtered = useMemo(
    () => (subs ?? []).filter((s) => matches(s, filter) && s.name.toLowerCase().includes(query.trim().toLowerCase())),
    [subs, query, filter],
  );

  return (
    <div className="px-5 pt-6">
      <div className="mb-5 flex items-center justify-between">
        <h1 className="page-title">{t("subs.title")}</h1>
        <Link to="/subscriptions/new" className="flex h-10 w-10 items-center justify-center rounded-full bg-accent shadow-glow" aria-label={t("subs.add")}>
          <Icon name="plus" className="h-5 w-5" strokeWidth={2.4} />
        </Link>
      </div>

      <div className="relative mb-4">
        <Icon name="search" className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
        <input className="input pl-11" placeholder={t("subs.search")} value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div className="-mx-5 mb-5 flex gap-2 overflow-x-auto px-5 pb-1">
        {FILTERS.map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={`chip ${filter === f ? "chip-active" : ""}`}>
            {t(`subs.${f}`)}
          </button>
        ))}
      </div>

      {isLoading ? (
        <Spinner />
      ) : filtered.length === 0 ? (
        <p className="py-12 text-center text-muted">{t("subs.empty")}</p>
      ) : (
        <ul className="space-y-3">
          {filtered.map((s) => (
            <li key={s.id}>
              <Link to={`/subscriptions/${s.id}`} className={`card flex items-center gap-3.5 p-4 ${s.status === "cancelled" ? "opacity-60" : ""}`}>
                <ServiceLogo name={s.name} src={s.catalogId ? catalog?.get(s.catalogId)?.logoUrl : null} size={52} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="flex min-w-0 items-center gap-1.5 font-semibold">
                      <span className="truncate">{s.name}</span>
                      {s.source !== "manual" && s.verifiedAt && (
                        <span title={t("subs.verified")} className="shrink-0 text-accent-soft">
                          <Icon name="shield" className="h-4 w-4" strokeWidth={2} />
                        </span>
                      )}
                    </p>
                    <StatusBadge s={s} />
                  </div>
                  <p className="mt-0.5 text-white/85">
                    <span className="font-semibold tabular-nums">{formatMoney(s.amountCents, s.currency)}</span>{" "}
                    <span className="text-sm text-muted">{t(`cycleShort.${s.billingCycle}`)}</span>
                  </p>
                  {s.status === "active" && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                      <Icon name="calendar" className="h-3.5 w-3.5" />
                      {t("subs.next", { date: formatLongDate(s.nextBillingDate) })}
                    </p>
                  )}
                </div>
                <Icon name="chevron" className="h-5 w-5 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
