import { useState } from "react";
import { useTranslation } from "react-i18next";
import Icon from "../components/Icon";
import PageHeader from "../components/PageHeader";
import { formatMoney } from "../lib/format";

const PRICE_MONTH_CENTS = 299;
const PRICE_YEAR_CENTS = 1999;

export default function Premium() {
  const { t } = useTranslation();
  const [clicked, setClicked] = useState(false);
  const features = ["f1", "f2", "f3", "f4"] as const;

  return (
    <div className="mx-auto max-w-lg">
      <PageHeader />
      <div className="px-5 pt-4">
        <section className="card relative overflow-hidden px-6 pb-8 pt-10 text-center">
          <div className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-48 w-48 rounded-full bg-accent/30 blur-3xl" />
          <Icon name="crown" className="relative mx-auto h-16 w-16 text-accent-soft" strokeWidth={1.4} />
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
          <button className="btn-primary mt-8" onClick={() => setClicked(true)}>{t("premium.cta")}</button>
          {clicked && <p className="mt-3 text-sm text-accent-soft">{t("premium.soon")}</p>}
          <p className="mt-4 font-semibold">
            {t("premium.price", { month: formatMoney(PRICE_MONTH_CENTS, "EUR"), year: formatMoney(PRICE_YEAR_CENTS, "EUR") })}
          </p>
        </section>
      </div>
    </div>
  );
}
