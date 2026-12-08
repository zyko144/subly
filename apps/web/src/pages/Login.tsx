import { useState, type FormEvent } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import GoogleButton from "../components/GoogleButton";
import Logo from "../components/Logo";
import PageHeader from "../components/PageHeader";
import { ApiRequestError } from "../lib/api";
import { useLogin, useRegister } from "../lib/queries";

export default function Login() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const mode = params.get("mode") === "register" ? "register" : "login";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const login = useLogin();
  const register = useRegister();
  const mutation = mode === "login" ? login : register;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === "login") login.mutate({ email, password }, { onSuccess: () => navigate("/", { replace: true }) });
    else
      register.mutate(
        { email, password, locale: i18n.language === "en" ? "en" : "fr", timezone: Intl.DateTimeFormat().resolvedOptions().timeZone },
        { onSuccess: () => navigate("/", { replace: true }) }, // empty dashboard sends new users to onboarding
      );
  };

  const error = mutation.error
    ? t(`errors.${mutation.error instanceof ApiRequestError ? mutation.error.code : "generic"}`, { defaultValue: t("errors.generic") })
    : null;

  return (
    <div className="mx-auto min-h-screen max-w-sm">
      <PageHeader />
      <div className="px-6 pt-6">
        <Logo size={48} />
        <h1 className="mt-5 text-3xl font-bold tracking-tight">{mode === "login" ? t("auth.loginTitle") : t("auth.registerTitle")}</h1>

        {params.get("error") === "google" && (
          <p className="mt-6 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">{t("auth.googleError")}</p>
        )}

        <div className="mt-8 space-y-4">
          <GoogleButton />
        </div>

        <form onSubmit={submit} className="mt-4 space-y-4">
          <div>
            <label className="label" htmlFor="email">{t("auth.email")}</label>
            <input id="email" type="email" autoComplete="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="password">{t("auth.password")}</label>
            <input
              id="password"
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              required
              minLength={mode === "register" ? 8 : undefined}
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {mode === "register" ? (
              <p className="mt-1.5 text-xs text-muted">{t("auth.passwordHint")}</p>
            ) : (
              <Link to="/forgot-password" className="mt-2 block text-right text-sm text-accent-soft">{t("auth.forgot")}</Link>
            )}
          </div>
          {error && <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>}
          {mode === "register" && (
            <p className="text-xs leading-relaxed text-muted">
              <Trans
                i18nKey="auth.terms"
                components={{
                  cgv: <Link to="/legal/cgv" className="text-accent-soft underline" />,
                  privacy: <Link to="/legal/confidentialite" className="text-accent-soft underline" />,
                }}
              />
            </p>
          )}
          <div className="pt-2">
            <button type="submit" className="btn-primary" disabled={mutation.isPending}>
              {mode === "login" ? t("auth.login") : t("auth.register")}
            </button>
          </div>
        </form>

        <button
          type="button"
          onClick={() => {
            setParams(mode === "login" ? { mode: "register" } : {}, { replace: true });
            login.reset();
            register.reset();
          }}
          className="mt-6 w-full text-center text-sm text-accent-soft"
        >
          {mode === "login" ? t("auth.switchToRegister") : t("auth.switchToLogin")}
        </button>
      </div>
    </div>
  );
}
