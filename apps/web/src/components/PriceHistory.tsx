import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { formatLongDate, formatMoney } from "../lib/format";
import { usePriceHistory } from "../lib/queries";
import Icon from "./Icon";

/** Price changes of one subscription, newest first (Premium). Free accounts see a teaser. */
export default function PriceHistory({ subscriptionId, premium }: { subscriptionId: string; premium: boolean }) {
  const { t } = useTranslation();
  const { data } = usePriceHistory(subscriptionId, premium);

  if (!premium) {
    return (
      <Link to="/premium" className="card mt-6 flex items-center gap-3 p-4">
        <Icon name="chart" className="h-6 w-6 text-accent-soft" />
        <span className="flex-1 text-sm text-white/85">{t("form.priceHistoryLocked")}</span>
        <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold">Pro</span>
      </Link>
    );
  }
  if (!data || data.history.length === 0) return null;

  const points = [...data.history].reverse();
  return (
    <section className="mt-6">
      <h2 className="mb-2 text-lg font-semibold">{t("form.priceHistory")}</h2>
      <ol className="card divide-y divide-line">
        {points.map((p, i) => {
          const previous = points[i + 1];
          const diff = previous ? p.amountCents - previous.amountCents : 0;
          return (
            <li key={p.changedAt} className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="text-sm text-muted">
                {previous ? t("form.priceSince", { date: formatLongDate(p.changedAt.slice(0, 10)) }) : t("form.priceStart")}
                {!previous && <span className="ml-1">· {formatLongDate(p.changedAt.slice(0, 10))}</span>}
              </span>
              <span className="flex items-center gap-2">
                {diff !== 0 && (
                  <span className={`flex items-center text-xs font-medium ${diff > 0 ? "text-red-400" : "text-good"}`}>
                    <Icon name={diff > 0 ? "arrowUp" : "arrowDown"} className="h-3.5 w-3.5" strokeWidth={2.2} />
                    {formatMoney(Math.abs(diff), data.currency)}
                  </span>
                )}
                <span className="font-semibold tabular-nums">{formatMoney(p.amountCents, data.currency)}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
