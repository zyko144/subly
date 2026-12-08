import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import type { User } from "@subly/shared";
import Logo from "../components/Logo";
import { api, ApiRequestError, json } from "../lib/api";
import { keys } from "../lib/queries";

export default function ResetPassword() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const reset = useMutation({
    mutationFn: () => api<{ user: User }>("/auth/password/reset", { method: "POST", body: json({ token, password }) }),
    onSuccess: ({ user }) => {
      qc.setQueryData(keys.me, user);
      navigate("/", { replace: true });
    },
  });

  const invalid = !token || (reset.error instanceof ApiRequestError && reset.error.code === "INVALID_RESET_TOKEN");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    reset.mutate();
  };

  return (
    <div className="mx-auto min-h-screen max-w-sm px-6 pt-16">
      <Logo size={48} />
      <h1 className="mt-5 text-3xl font-bold tracking-tight">{t("auth.resetTitle")}</h1>
      {invalid ? (
        <>
          <p className="mt-6 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">{t("auth.resetInvalid")}</p>
          <Link to="/forgot-password" className="btn-primary mt-6 block text-center">{t("auth.forgotSend")}</Link>
        </>
      ) : (
        <form onSubmit={submit} className="mt-8 space-y-4">
          <div>
            <label className="label" htmlFor="password">{t("settings.newPassword")}</label>
            <input id="password" type="password" autoComplete="new-password" required minLength={8} className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
            <p className="mt-1.5 text-xs text-muted">{t("auth.passwordHint")}</p>
          </div>
          {reset.isError && <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">{t("errors.generic")}</p>}
          <button type="submit" className="btn-primary" disabled={reset.isPending}>{t("auth.resetSave")}</button>
        </form>
      )}
    </div>
  );
}
