import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { STATUSES, type SubscriptionStatus } from "@subly/shared";
import ServiceLogo from "../components/ServiceLogo";
import Spinner from "../components/Spinner";
import { formatDate, formatMoney } from "../lib/format";
import { useCatalogMap, useSubscriptions } from "../lib/queries";

export default function Subscriptions() {
  const { t } = useTranslation();
  const { data: subs, isLoading } = useSubscriptions();
  const { data: catalog } = useCatalogMap();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<SubscriptionStatus | "all">("all");

  const filtered = useMemo(
    () =>
      (subs ?? []).filter(
        (s) => (status === "all" || s.status === status) && s.name.toLowerCase().includes(query.trim().toLowerCase()),
      ),
    [subs, query, status],
  );

  return (
    <div className="px-5 pt-8">
      <h1 className="mb-5 text-2xl font-bold">{t("subs.title")}</h1>
      <input className="input mb-3" placeholder={t("subs.search")} value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
        {(["all", ...STATUSES] as const).map((s) => (
          <button key={s} onClick={() => setStatus(s)} className={`chip ${status === s ? "chip-active" : ""}`}>
            {s === "all" ? t("subs.all") : t(`status.${s}`)}
          </button>
        ))}
      </div>

      {isLoading ? (
        <Spinner />
      ) : filtered.length === 0 ? (
        <p className="py-12 text-center text-white/50">{t("subs.empty")}</p>
      ) : (
        <ul className="space-y-3">
          {filtered.map((s) => (
            <li key={s.id}>
              <Link to={`/subscriptions/${s.id}`} className={`card flex items-center gap-3 p-4 ${s.status !== "active" ? "opacity-60" : ""}`}>
                <ServiceLogo name={s.name} src={s.catalogId ? catalog?.get(s.catalogId)?.logoUrl : null} size={44} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{s.name}</p>
                  <p className="text-sm text-white/50">
                    {s.status === "active" ? t("subs.next", { date: formatDate(s.nextBillingDate) }) : t(`status.${s.status}`)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold tabular-nums">{formatMoney(s.amountCents, s.currency)}</p>
                  <p className="text-xs text-white/50">{t(`cycle.${s.billingCycle}`)}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
