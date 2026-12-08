import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { CURRENCIES, FREE_PLAN_LIMIT, LOCALES } from "@subly/shared";
import { useDeleteAccount, useLogout, useMe, useUpdateMe } from "../lib/queries";

const LANGUAGE_NAMES: Record<(typeof LOCALES)[number], string> = { fr: "Français", en: "English" };
const REMIND_OPTIONS = [0, 1, 3, 7];

export default function Settings() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { data: me } = useMe();
  const update = useUpdateMe();
  const logout = useLogout();
  const deleteAccount = useDeleteAccount();

  if (!me) return null;

  return (
    <div className="space-y-6 px-5 pt-8">
      <h1 className="text-2xl font-bold">{t("settings.title")}</h1>
      <p className="text-sm text-white/50">{me.email}</p>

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

        <div>
          <span className="label">{t("settings.remind")}</span>
          <div className="flex gap-2 overflow-x-auto">
            {REMIND_OPTIONS.map((d) => (
              <button
                key={d}
                onClick={() => update.mutate({ defaultRemindDays: d })}
                className={`chip ${me.defaultRemindDays === d ? "chip-active" : ""}`}
              >
                {d === 0 ? t("form.remindSameDay") : t("form.remindDays", { count: d })}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="card flex items-center justify-between p-5">
        <span className="text-white/70">{t("settings.plan")}</span>
        <span className="font-medium">
          {me.plan === "premium" ? t("settings.premium") : t("settings.free", { limit: FREE_PLAN_LIMIT })}
        </span>
      </section>

      <div className="space-y-3 pb-4">
        <button className="btn-ghost" onClick={() => logout.mutate(undefined, { onSettled: () => navigate("/login") })}>
          {t("settings.logout")}
        </button>
        <button
          className="w-full py-3 text-sm text-red-300/80"
          onClick={() => {
            if (window.confirm(t("settings.confirmDeleteAccount"))) {
              deleteAccount.mutate(undefined, { onSuccess: () => navigate("/login") });
            }
          }}
        >
          {t("settings.deleteAccount")}
        </button>
      </div>
    </div>
  );
}
