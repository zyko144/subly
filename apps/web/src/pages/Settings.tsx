import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { FREE_PLAN_LIMIT } from "@subly/shared";
import Icon, { type IconName } from "../components/Icon";
import { useConnections, useDeleteAccount, useLogout, useMe } from "../lib/queries";

const APP_VERSION = "1.0.0";

function Row({ icon, title, sub, to, right, download }: { icon: IconName; title: string; sub?: string; to: string; right?: ReactNode; download?: boolean }) {
  const content = (
    <>
      <Icon name={icon} className="h-6 w-6 text-white/80" />
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{title}</span>
        {sub && <span className="block truncate text-xs text-muted">{sub}</span>}
      </span>
      {right ?? <Icon name="chevron" className="h-5 w-5 text-muted" />}
    </>
  );
  const cls = "flex items-center gap-4 px-4 py-3.5";
  // A real link so the browser downloads the file the API streams (the session cookie goes along).
  return download ? (
    <a href={to} download className={cls}>{content}</a>
  ) : (
    <Link to={to} className={cls}>{content}</Link>
  );
}

export default function Settings() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: me } = useMe();
  const logout = useLogout();
  const deleteAccount = useDeleteAccount();
  const { data: connections } = useConnections();
  // Linked accounts only show up once a provider (bank or Spotify) is configured on the server.
  const linkingAvailable = !!connections && (connections.bank.enabled || connections.spotify.enabled);

  if (!me) return null;
  const premium = me.plan === "premium";
  const name = me.email.split("@")[0];

  return (
    <div className="space-y-4 px-5 pb-4 pt-6">
      <h1 className="page-title flex items-center gap-2.5">
        <Icon name="settings" className="h-7 w-7" /> {t("settings.title")}
      </h1>

      <Link to="/settings/account" className="card flex items-center gap-4 p-4">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-accent-soft/40 to-raised text-xl font-semibold uppercase">
          {name.charAt(0)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-lg font-semibold capitalize">{name}</span>
          <span className="block truncate text-sm text-muted">{me.email}</span>
        </span>
        <Icon name="chevron" className="h-5 w-5 text-muted" />
      </Link>

      <nav className="card divide-y divide-line">
        {linkingAvailable && <Row icon="link" title={t("connections.title")} sub={t("connections.rowSub")} to="/settings/connections" />}
        <Row icon="user" title={t("settings.account")} sub={t("settings.accountSub")} to="/settings/account" />
        <Row icon="globe" title={t("settings.preferences")} sub={t("settings.preferencesSub")} to="/settings/preferences" />
        <Row icon="bell" title={t("settings.notifications")} sub={t("settings.notificationsSub")} to="/settings/preferences#notifications" />
        <Row
          icon="crown"
          title={premium ? t("settings.managePremium") : t("settings.premium")}
          sub={premium ? undefined : t("settings.planFree", { limit: FREE_PLAN_LIMIT })}
          to="/premium"
          right={
            premium ? (
              <span className="rounded-full bg-good/15 px-2.5 py-0.5 text-xs font-semibold text-good">Pro ✓</span>
            ) : (
              <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold">Pro</span>
            )
          }
        />
        {premium ? (
          <Row icon="download" title={t("settings.export")} sub={t("settings.exportSub")} to="/api/v1/export/subscriptions.csv" download right={<span />} />
        ) : (
          <Row
            icon="download"
            title={t("settings.export")}
            sub={t("settings.exportSub")}
            to="/premium"
            right={<span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold">Pro</span>}
          />
        )}
        <Row icon="info" title={t("settings.legal")} sub={t("settings.version", { version: APP_VERSION })} to="/legal/mentions" />
      </nav>

      <button
        className="w-full rounded-xl border border-red-500/30 bg-red-500/10 py-3 font-medium text-red-400"
        onClick={() => logout.mutate(undefined, { onSettled: () => navigate("/welcome") })}
      >
        {t("settings.logout")}
      </button>
      <button
        className="w-full py-2 text-sm text-muted"
        onClick={() => {
          if (window.confirm(t("settings.confirmDeleteAccount"))) {
            deleteAccount.mutate(undefined, { onSuccess: () => navigate("/welcome") });
          }
        }}
      >
        {t("settings.deleteAccount")}
      </button>
    </div>
  );
}
