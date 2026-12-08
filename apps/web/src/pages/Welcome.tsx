import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import Icon, { type IconName } from "../components/Icon";
import Logo from "../components/Logo";

const features: { icon: IconName; key: "f1" | "f2" | "f3" }[] = [
  { icon: "bell", key: "f1" },
  { icon: "chart", key: "f2" },
  { icon: "bolt", key: "f3" },
];

export default function Welcome() {
  const { t, i18n } = useTranslation();
  return (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col px-7 pb-10 pt-16">
      <div className="text-center">
        <Logo size={96} />
        <h1 className="mt-4 text-5xl font-bold tracking-tight">Subly</h1>
        <p className="mx-auto mt-4 max-w-[16rem] text-xl leading-snug text-white/85">{t("welcome.tagline")}</p>
      </div>

      <ul className="mt-12 space-y-5">
        {features.map((f) => (
          <li key={f.key} className="flex items-center gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-line bg-card text-accent-soft">
              <Icon name={f.icon} className="h-6 w-6" />
            </span>
            <span className="text-white/85">{t(`welcome.${f.key}`)}</span>
          </li>
        ))}
      </ul>

      <div className="mt-auto space-y-4 pt-12">
        <Link to="/login?mode=register" className="btn-primary flex items-center justify-center gap-2">
          {t("welcome.start")} <Icon name="arrowRight" className="h-5 w-5" />
        </Link>
        <Link to="/login" className="block text-center text-sm text-muted">{t("welcome.haveAccount")}</Link>
        <div className="flex justify-center gap-4 text-xs text-muted">
          <Link to="/legal/mentions">Mentions légales</Link>
          <Link to="/legal/cgv">CGU/CGV</Link>
          <Link to="/legal/confidentialite">Confidentialité</Link>
        </div>
        <div className="flex justify-center gap-2 pt-2">
          {(["fr", "en"] as const).map((l) => (
            <button
              key={l}
              onClick={() => void i18n.changeLanguage(l)}
              className={`rounded-full border px-4 py-1.5 text-sm ${i18n.language === l ? "border-accent text-white" : "border-line text-muted"}`}
            >
              {l === "fr" ? "🇫🇷 FR" : "🇬🇧 EN"}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
