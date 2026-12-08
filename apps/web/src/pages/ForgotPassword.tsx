import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import PageHeader from "../components/PageHeader";
import { api, json } from "../lib/api";

export default function ForgotPassword() {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const send = useMutation({ mutationFn: () => api<void>("/auth/password/forgot", { method: "POST", body: json({ email }) }) });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    send.mutate();
  };

  return (
    <div className="mx-auto min-h-screen max-w-sm">
      <PageHeader />
      <div className="px-6 pt-6">
        <h1 className="text-3xl font-bold tracking-tight">{t("auth.forgotTitle")}</h1>
        <p className="mt-2 text-white/70">{t("auth.forgotSubtitle")}</p>
        {send.isSuccess ? (
          <p className="mt-8 rounded-xl bg-good/10 px-4 py-3 text-sm text-good">{t("auth.forgotSent")}</p>
        ) : (
          <form onSubmit={submit} className="mt-8 space-y-4">
            <div>
              <label className="label" htmlFor="email">{t("auth.email")}</label>
              <input id="email" type="email" autoComplete="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            {send.isError && <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">{t("errors.generic")}</p>}
            <button type="submit" className="btn-primary" disabled={send.isPending}>{t("auth.forgotSend")}</button>
          </form>
        )}
        <Link to="/login" className="mt-6 block text-center text-sm text-accent-soft">{t("auth.backToLogin")}</Link>
      </div>
    </div>
  );
}
