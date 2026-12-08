import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import Icon from "../components/Icon";
import PageHeader from "../components/PageHeader";
import ServiceLogo from "../components/ServiceLogo";
import Spinner from "../components/Spinner";
import { ApiRequestError } from "../lib/api";
import { formatLongDate } from "../lib/format";
import { useBanks, useConnectionAction, useConnections, useStartLink } from "../lib/queries";

function Notice({ tone, children }: { tone: "good" | "bad" | "info"; children: React.ReactNode }) {
  const cls = tone === "good" ? "bg-good/10 text-good" : tone === "bad" ? "bg-red-500/10 text-red-300" : "bg-accent/10 text-accent-soft";
  return <p className={`rounded-xl px-4 py-3 text-sm ${cls}`}>{children}</p>;
}

function BankPicker({ onPick, busy }: { onPick: (name: string) => void; busy: boolean }) {
  const { t } = useTranslation();
  const { data: banks, isLoading, error } = useBanks(true);
  const [q, setQ] = useState("");
  const list = useMemo(() => (banks ?? []).filter((b) => b.name.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 40), [banks, q]);
  if (error) return <Notice tone="bad">{t("errors.generic")}</Notice>;
  return (
    <div className="space-y-3">
      <div className="relative">
        <Icon name="search" className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
        <input autoFocus className="input pl-11" placeholder={t("connections.bankSearch")} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {isLoading ? (
        <Spinner />
      ) : (
        <ul className="max-h-80 divide-y divide-line overflow-y-auto rounded-xl border border-line">
          {list.map((b) => (
            <li key={b.name}>
              <button disabled={busy} onClick={() => onPick(b.name)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-raised disabled:opacity-50">
                {b.logo ? <img src={b.logo} alt="" className="h-8 w-8 rounded-lg bg-white object-contain p-1" /> : <ServiceLogo name={b.name} size={32} />}
                <span className="flex-1">{b.name}</span>
                <Icon name="chevron" className="h-4 w-4 text-muted" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function Connections() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const { data, isLoading } = useConnections();
  const start = useStartLink();
  const action = useConnectionAction();
  const [picking, setPicking] = useState(false);
  const [result] = useState(() => Object.fromEntries(params.entries()));

  // Show the callback result once, then clean the URL.
  useEffect(() => {
    if (params.size) setParams({}, { replace: true });
  }, [params, setParams]);

  if (isLoading || !data) return <Spinner full />;
  const errorOf = (e: unknown) => t(`errors.${e instanceof ApiRequestError ? e.code : "generic"}`, { defaultValue: t("errors.generic") });

  return (
    <div className="mx-auto max-w-lg pb-10">
      <PageHeader title={t("connections.title")} />
      <div className="space-y-4 px-5 pt-5">
        <p className="text-sm leading-relaxed text-white/75">{t("connections.intro")}</p>

        {result.bank === "ok" && (
          <Notice tone="good">
            {t("connections.bankOk", { created: result.created ?? 0, updated: result.updated ?? 0, cancelled: result.cancelled ?? 0 })}
            {Number(result.skipped) > 0 && (
              <>
                {" "}
                <Link to="/premium" className="underline">{t("connections.bankSkipped", { count: Number(result.skipped) })}</Link>
              </>
            )}
          </Notice>
        )}
        {result.bank === "error" && <Notice tone="bad">{t("connections.bankError")}</Notice>}
        {result.spotify === "ok" && <Notice tone="good">{t("connections.spotifyOk", { plan: result.plan })}</Notice>}
        {result.spotify === "error" && <Notice tone="bad">{t("connections.spotifyError")}</Notice>}
        {(start.error || action.error) && <Notice tone="bad">{errorOf(start.error ?? action.error)}</Notice>}

        {(data.bank.enabled || data.bank.connections.length > 0) && (
        <section className="card space-y-4 p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent/15 text-accent-soft">
              <Icon name="bank" className="h-6 w-6" />
            </span>
            <h2 className="text-lg font-semibold">{t("connections.bankTitle")}</h2>
          </div>
          <p className="text-sm text-white/70">{t("connections.bankDesc")}</p>

          {data.bank.connections.map((c) => (
            <div key={c.id} className="rounded-xl border border-line bg-raised p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold">{c.bankName}</p>
                <span className={`text-xs font-medium ${c.status === "active" ? "text-good" : "text-amber-300"}`}>{t(`connections.status.${c.status}`)}</span>
              </div>
              {c.accounts.length > 0 && <p className="mt-1 text-xs text-muted">{c.accounts.map((a) => a.label ?? a.ibanMasked).filter(Boolean).join(" · ")}</p>}
              <p className="mt-1 text-xs text-muted">
                {c.lastSyncAt ? t("connections.lastSync", { date: formatLongDate(c.lastSyncAt.slice(0, 10)) }) : t("connections.neverSynced")}
                {c.validUntil && <> · {t("connections.validUntil", { date: formatLongDate(c.validUntil.slice(0, 10)) })}</>}
              </p>
              <div className="mt-3 flex gap-2">
                {c.status === "expired" ? (
                  <button className="chip chip-active" onClick={() => start.mutate({ kind: "bank", bankName: c.bankName })} disabled={start.isPending}>
                    {t("connections.bankConnect")}
                  </button>
                ) : (
                  <button className="chip" disabled={action.isPending} onClick={() => action.mutate({ path: `/bank/${c.id}/sync`, method: "POST" })}>
                    {t("connections.syncNow")}
                  </button>
                )}
                <button
                  className="chip text-red-300"
                  disabled={action.isPending}
                  onClick={() => window.confirm(t("connections.confirmDisconnect")) && action.mutate({ path: `/bank/${c.id}`, method: "DELETE" })}
                >
                  {t("connections.disconnect")}
                </button>
              </div>
            </div>
          ))}

          {!data.bank.enabled ? (
            <Notice tone="info">{t("connections.bankDisabled")}</Notice>
          ) : picking ? (
            <BankPicker busy={start.isPending} onPick={(bankName) => start.mutate({ kind: "bank", bankName })} />
          ) : (
            <button className="btn-primary" onClick={() => setPicking(true)}>{t("connections.bankConnect")}</button>
          )}
        </section>
        )}

        {(data.spotify.enabled || data.spotify.link) && (
        <section className="card space-y-4 p-5">
          <div className="flex items-center gap-3">
            <ServiceLogo name="Spotify" src="https://www.google.com/s2/favicons?domain=spotify.com&sz=128" size={44} />
            <h2 className="text-lg font-semibold">{t("connections.spotifyTitle")}</h2>
          </div>
          <p className="text-sm text-white/70">{t("connections.spotifyDesc")}</p>
          {data.spotify.link ? (
            <div className="rounded-xl border border-line bg-raised p-4">
              <p className="font-semibold capitalize">{t("connections.spotifyPlan", { plan: data.spotify.link.plan ?? "?" })}</p>
              {data.spotify.link.lastCheckedAt && (
                <p className="mt-1 text-xs text-muted">{t("connections.lastSync", { date: formatLongDate(data.spotify.link.lastCheckedAt.slice(0, 10)) })}</p>
              )}
              {data.spotify.link.lastError && <p className="mt-1 text-xs text-amber-300">{data.spotify.link.lastError}</p>}
              <div className="mt-3 flex gap-2">
                <button className="chip" disabled={action.isPending} onClick={() => action.mutate({ path: "/spotify/check", method: "POST" })}>{t("connections.checkNow")}</button>
                <button className="chip text-red-300" disabled={action.isPending} onClick={() => action.mutate({ path: "/spotify", method: "DELETE" })}>{t("connections.disconnect")}</button>
              </div>
            </div>
          ) : data.spotify.enabled ? (
            <button className="btn-ghost" onClick={() => start.mutate({ kind: "spotify" })} disabled={start.isPending}>{t("connections.spotifyConnect")}</button>
          ) : (
            <Notice tone="info">{t("connections.spotifyDisabled")}</Notice>
          )}
        </section>
        )}

        <section className="px-1">
          <h2 className="font-semibold">{t("connections.others")}</h2>
          <p className="mt-1 text-sm text-muted">{t("connections.othersDesc")}</p>
        </section>
      </div>
    </div>
  );
}
