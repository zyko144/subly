import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import type { User } from "@subly/shared";
import PageHeader from "../components/PageHeader";
import { api, ApiRequestError, json } from "../lib/api";
import { keys, useMe } from "../lib/queries";

function useAccountMutation<T>(path: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: T) => api<{ user: User }>(path, { method: "PATCH", body: json(body) }),
    onSuccess: ({ user }) => qc.setQueryData(keys.me, user),
  });
}

function ErrorLine({ error }: { error: unknown }) {
  const { t } = useTranslation();
  if (!error) return null;
  const code = error instanceof ApiRequestError ? error.code : "generic";
  return <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">{t(`errors.${code}`, { defaultValue: t("errors.generic") })}</p>;
}

export default function Account() {
  const { t } = useTranslation();
  const { data: me } = useMe();
  const changeEmail = useAccountMutation<{ email: string; password?: string }>("/me/email");
  const changePassword = useAccountMutation<{ currentPassword?: string; newPassword: string }>("/me/password");
  const [email, setEmail] = useState("");
  const [emailPassword, setEmailPassword] = useState("");
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");

  if (!me) return null;

  const submitEmail = (e: FormEvent) => {
    e.preventDefault();
    changeEmail.mutate(
      { email, password: me.hasPassword ? emailPassword : undefined },
      { onSuccess: () => { setEmail(""); setEmailPassword(""); } },
    );
  };
  const submitPassword = (e: FormEvent) => {
    e.preventDefault();
    changePassword.mutate(
      { currentPassword: me.hasPassword ? current : undefined, newPassword: next },
      { onSuccess: () => { setCurrent(""); setNext(""); } },
    );
  };

  return (
    <div className="mx-auto max-w-lg pb-10">
      <PageHeader title={t("settings.account")} />
      <div className="space-y-4 px-5 pt-5">
        <form onSubmit={submitEmail} className="card space-y-4 p-5">
          <div>
            <h2 className="font-semibold">{t("settings.changeEmail")}</h2>
            <p className="text-sm text-muted">{me.email}</p>
            {me.googleLinked && <p className="mt-1 text-xs text-accent-soft">{t("settings.googleLinked")}</p>}
          </div>
          <input type="email" required autoComplete="email" placeholder={t("settings.newEmail")} className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
          {me.hasPassword && (
            <input type="password" required autoComplete="current-password" placeholder={t("settings.currentPassword")} className="input" value={emailPassword} onChange={(e) => setEmailPassword(e.target.value)} />
          )}
          <ErrorLine error={changeEmail.error} />
          <button type="submit" className="btn-ghost" disabled={changeEmail.isPending}>
            {changeEmail.isSuccess ? t("settings.saved") : t("settings.save")}
          </button>
        </form>

        <form onSubmit={submitPassword} className="card space-y-4 p-5">
          <div>
            <h2 className="font-semibold">{me.hasPassword ? t("settings.changePassword") : t("settings.setPassword")}</h2>
            {!me.hasPassword && <p className="mt-1 text-sm text-muted">{t("settings.setPasswordHint")}</p>}
          </div>
          {me.hasPassword && (
            <input type="password" required autoComplete="current-password" placeholder={t("settings.currentPassword")} className="input" value={current} onChange={(e) => setCurrent(e.target.value)} />
          )}
          <input type="password" required minLength={8} autoComplete="new-password" placeholder={t("settings.newPassword")} className="input" value={next} onChange={(e) => setNext(e.target.value)} />
          <ErrorLine error={changePassword.error} />
          <button type="submit" className="btn-ghost" disabled={changePassword.isPending}>
            {changePassword.isSuccess ? t("settings.saved") : t("settings.save")}
          </button>
        </form>
      </div>
    </div>
  );
}
