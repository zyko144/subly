import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { ApiRequestError } from "../lib/api";
import { useLogin, useRegister } from "../lib/queries";

export default function Login() {
  const { t, i18n } = useTranslation();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const login = useLogin();
  const register = useRegister();
  const mutation = mode === "login" ? login : register;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === "login") login.mutate({ email, password });
    else register.mutate({ email, password, locale: i18n.language === "en" ? "en" : "fr" });
  };

  const error = mutation.error
    ? t(`errors.${mutation.error instanceof ApiRequestError ? mutation.error.code : "generic"}`, {
        defaultValue: t("errors.generic"),
      })
    : null;

  return (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6">
      <div className="mb-10 text-center">
        <img src="/icon.svg" alt="" className="mx-auto mb-4 h-16 w-16" />
        <h1 className="text-3xl font-bold">Subly</h1>
        <p className="mt-2 text-white/60">{t("auth.tagline")}</p>
      </div>

      <form onSubmit={submit} className="space-y-4">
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
          {mode === "register" && <p className="mt-1 text-xs text-white/40">{t("auth.passwordHint")}</p>}
        </div>
        {error && <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>}
        <button type="submit" className="btn-primary" disabled={mutation.isPending}>
          {mode === "login" ? t("auth.login") : t("auth.register")}
        </button>
      </form>

      <button
        type="button"
        onClick={() => {
          setMode(mode === "login" ? "register" : "login");
          login.reset();
          register.reset();
        }}
        className="mt-6 text-sm text-accent-soft"
      >
        {mode === "login" ? t("auth.switchToRegister") : t("auth.switchToLogin")}
      </button>
    </div>
  );
}
