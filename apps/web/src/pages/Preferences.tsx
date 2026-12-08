import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { CURRENCIES, LOCALES } from "@subly/shared";
import PageHeader from "../components/PageHeader";
import { disablePush, enablePush, getPushState, sendTestPush, type PushState } from "../lib/push";
import { useMe, useUpdateMe } from "../lib/queries";

const LANGUAGE_NAMES: Record<(typeof LOCALES)[number], string> = { fr: "🇫🇷 Français", en: "🇬🇧 English" };
const REMIND_OPTIONS = [0, 1, 3, 7];

function Switch({ on, onChange, disabled, label }: { on: boolean; onChange: () => void; disabled?: boolean; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={`relative h-7 w-12 shrink-0 rounded-full transition disabled:opacity-40 ${on ? "bg-accent" : "bg-line"}`}
    >
      <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${on ? "left-6" : "left-1"}`} />
    </button>
  );
}

function PushSettings() {
  const { t } = useTranslation();
  const update = useUpdateMe();
  const [state, setState] = useState<PushState | "loading">("loading");
  const [busy, setBusy] = useState(false);
  const [testMsg, setTestMsg] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getPushState().then(setState, () => setState("unsupported"));
  }, []);

  const toggle = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const next = state === "on" ? await disablePush() : await enablePush();
      setState(next);
      if (next === "on") update.mutate({ notifyPush: true });
    } catch (err) {
      // e.g. private browsing, or the push service is unreachable
      console.warn("Push subscription failed", err);
      setFailed(true);
      setState(await getPushState().catch(() => "unsupported" as const));
    } finally {
      setBusy(false);
    }
  };

  const test = async () => {
    setTestMsg(null);
    try {
      await sendTestPush();
      setTestMsg(t("settings.pushTestSent"));
    } catch {
      setTestMsg(t("errors.generic"));
    }
  };

  const hint =
    state === "unsupported" ? t("settings.pushUnsupported") : state === "denied" ? t("settings.pushDenied") : state === "disabled" ? t("settings.pushDisabled") : failed ? t("settings.pushFailed") : null;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="font-medium">{t("settings.pushTitle")}</p>
          <p className="text-xs text-muted">{state === "on" ? t("settings.pushOn") : t("settings.pushSub")}</p>
        </div>
        <Switch
          label={t("settings.pushTitle")}
          on={state === "on"}
          onChange={() => void toggle()}
          disabled={busy || state === "loading" || state === "unsupported" || state === "disabled" || state === "denied"}
        />
      </div>
      {hint && <p className="rounded-xl bg-amber-400/10 px-3 py-2 text-xs text-amber-200">{hint}</p>}
      {state === "on" && (
        <button onClick={() => void test()} className="text-sm text-accent-soft">
          {t("settings.pushTest")}
          {testMsg && <span className="ml-2 text-muted">· {testMsg}</span>}
        </button>
      )}
    </div>
  );
}

export default function Preferences() {
  const { t, i18n } = useTranslation();
  const { data: me } = useMe();
  const update = useUpdateMe();
  if (!me) return null;
  const premium = me.plan === "premium";

  return (
    <div className="mx-auto max-w-lg pb-8">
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

        <h2 id="notifications" className="px-1 pt-2 text-lg font-semibold">{t("settings.notifications")}</h2>
        <section className="card divide-y divide-line">
          <div className="p-5">
            <PushSettings />
          </div>

          <div className="flex items-center justify-between gap-4 p-5">
            <div className="min-w-0">
              <p className="flex items-center gap-2 font-medium">
                {t("settings.emailTitle")}
                {!premium && <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold">Pro</span>}
              </p>
              {premium ? (
                <p className="truncate text-xs text-muted">{t("settings.emailSub", { email: me.email })}</p>
              ) : (
                <Link to="/premium" className="text-xs text-accent-soft">{t("settings.emailPremium")}</Link>
              )}
            </div>
            <Switch
              label={t("settings.emailTitle")}
              on={premium && me.notifyEmail}
              disabled={!premium}
              onChange={() => update.mutate({ notifyEmail: !me.notifyEmail })}
            />
          </div>

          <div className="space-y-3 p-5">
            <span className="label">{t("settings.remind")}</span>
            <div className="flex flex-wrap gap-2">
              {REMIND_OPTIONS.map((d) => (
                <button key={d} onClick={() => update.mutate({ defaultRemindDays: d })} className={`chip ${me.defaultRemindDays === d ? "chip-active" : ""}`}>
                  {d === 0 ? t("form.remindSameDay") : t("form.remindDays", { count: d })}
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
