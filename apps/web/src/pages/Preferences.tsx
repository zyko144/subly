import { useTranslation } from "react-i18next";
import { CURRENCIES, LOCALES } from "@subly/shared";
import PageHeader from "../components/PageHeader";
import { useMe, useUpdateMe } from "../lib/queries";

const LANGUAGE_NAMES: Record<(typeof LOCALES)[number], string> = { fr: "🇫🇷 Français", en: "🇬🇧 English" };
const REMIND_OPTIONS = [0, 1, 3, 7];

export default function Preferences() {
  const { t, i18n } = useTranslation();
  const { data: me } = useMe();
  const update = useUpdateMe();
  if (!me) return null;

  return (
    <div className="mx-auto max-w-lg">
      <PageHeader title={t("settings.preferences")} />
      <div className="space-y-4 px-5 pt-5">
        <section className="card space-y-5 p-5">
          <div>
            <span className="label">{t("settings.language")}</span>
            <div className="flex gap-2">
              {LOCALES.map((l) => (
                <button
                  key={l}
                  onClick={() => {
                    void i18n.changeLanguage(l);
                    update.mutate({ locale: l });
                  }}
                  className={`chip ${me.locale === l ? "chip-active" : ""}`}
                >
                  {LANGUAGE_NAMES[l]}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label" htmlFor="currency">{t("settings.currency")}</label>
            <select
              id="currency"
              className="input"
              value={me.baseCurrency}
              onChange={(e) => update.mutate({ baseCurrency: e.target.value as (typeof CURRENCIES)[number] })}
            >
              {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
        </section>

        <section id="notifications" className="card space-y-3 p-5">
          <span className="label">{t("settings.remind")}</span>
          <div className="flex flex-wrap gap-2">
            {REMIND_OPTIONS.map((d) => (
              <button key={d} onClick={() => update.mutate({ defaultRemindDays: d })} className={`chip ${me.defaultRemindDays === d ? "chip-active" : ""}`}>
                {d === 0 ? t("form.remindSameDay") : t("form.remindDays", { count: d })}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted">{t("settings.notificationsSoon")}</p>
        </section>
      </div>
    </div>
  );
}
