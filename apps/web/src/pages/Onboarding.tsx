import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { BILLING_CYCLES, CURRENCIES, type BillingCycle, type CatalogService } from "@subly/shared";
import Icon from "../components/Icon";
import PageHeader from "../components/PageHeader";
import ServiceLogo from "../components/ServiceLogo";
import { ApiRequestError } from "../lib/api";
import { defaultNextDate, parseAmount } from "../lib/format";
import { markOnboarded } from "../lib/onboarding";
import { useBulkCreate, useCatalog, useConnections, useMe, usePopularCatalog } from "../lib/queries";

interface Draft {
  service: CatalogService;
  amount: string;
  cycle: BillingCycle;
  nextBillingDate: string;
}

export default function Onboarding() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: me } = useMe();
  const { data: popular } = usePopularCatalog();
  const [search, setSearch] = useState("");
  const { data: results } = useCatalog(search);
  const [step, setStep] = useState<"pick" | "details">("pick");
  const [selected, setSelected] = useState<Map<number, CatalogService>>(new Map());
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [invalid, setInvalid] = useState<Set<number>>(new Set());
  const bulk = useBulkCreate();
  const { data: connections } = useConnections();
  const currency = (me?.baseCurrency ?? "EUR") as (typeof CURRENCIES)[number];

  const toggle = (s: CatalogService) =>
    setSelected((prev) => {
      const next = new Map(prev);
      if (next.has(s.id)) next.delete(s.id);
      else next.set(s.id, s);
      return next;
    });

  const finish = (to = "/") => {
    markOnboarded();
    navigate(to, { replace: true });
  };

  const goDetails = () => {
    setDrafts(
      [...selected.values()].map((s) => ({
        service: s,
        amount: s.defaultAmountCents != null ? (s.defaultAmountCents / 100).toFixed(2).replace(".", ",") : "",
        cycle: s.defaultCycle ?? "monthly",
        nextBillingDate: defaultNextDate(s.defaultCycle ?? "monthly"),
      })),
    );
    setStep("details");
  };

  const submit = () => {
    const bad = new Set(drafts.filter((d) => parseAmount(d.amount) === null || !d.amount).map((d) => d.service.id));
    setInvalid(bad);
    if (bad.size) return;
    bulk.mutate(
      drafts.map((d) => ({
        catalogId: d.service.id,
        name: d.service.name,
        amountCents: parseAmount(d.amount)!,
        currency,
        billingCycle: d.cycle,
        nextBillingDate: d.nextBillingDate,
        category: d.service.category,
      })),
      { onSuccess: () => finish() },
    );
  };

  const update = (id: number, patch: Partial<Draft>) =>
    setDrafts((ds) => ds.map((d) => (d.service.id === id ? { ...d, ...patch } : d)));

  if (step === "details") {
    const errorCode = bulk.error instanceof ApiRequestError ? bulk.error.code : bulk.error ? "generic" : null;
    return (
      <div className="mx-auto flex min-h-screen max-w-lg flex-col">
        <PageHeader />
        <div className="flex-1 px-5 pt-4">
          <h1 className="page-title text-[28px] leading-tight">{t("onboarding.detailsTitle")}</h1>
          <p className="mt-2 text-white/70">{t("onboarding.detailsSubtitle")}</p>
          <ul className="mt-6 space-y-3">
            {drafts.map((d) => (
              <li key={d.service.id} className="card space-y-3 p-4">
                <div className="flex items-center gap-3">
                  <ServiceLogo name={d.service.name} src={d.service.logoUrl} />
                  <span className="flex-1 font-semibold">{d.service.name}</span>
                </div>
                <div className="grid grid-cols-[1fr_1fr] gap-2">
                  <div className="relative">
                    <input
                      inputMode="decimal"
                      aria-label={t("form.amount")}
                      className={`input pr-9 ${invalid.has(d.service.id) ? "border-red-400" : ""}`}
                      value={d.amount}
                      onChange={(e) => update(d.service.id, { amount: e.target.value })}
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted">{currency}</span>
                  </div>
                  <select aria-label={t("form.cycle")} className="input" value={d.cycle} onChange={(e) => update(d.service.id, { cycle: e.target.value as BillingCycle })}>
                    {BILLING_CYCLES.map((c) => <option key={c} value={c}>{t(`cycle.${c}`)}</option>)}
                  </select>
                </div>
                <label className="flex items-center justify-between gap-3 text-sm text-muted">
                  {t("form.nextDate")}
                  <input type="date" className="input w-auto py-2" value={d.nextBillingDate} onChange={(e) => update(d.service.id, { nextBillingDate: e.target.value })} />
                </label>
              </li>
            ))}
          </ul>
          {errorCode && (
            <p className="mt-4 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">{t(`errors.${errorCode}`, { defaultValue: t("errors.generic") })}</p>
          )}
        </div>
        <div className="sticky bottom-0 bg-gradient-to-t from-ink via-ink/95 to-transparent px-5 pb-8 pt-6">
          <button className="btn-primary" onClick={submit} disabled={bulk.isPending}>{t("onboarding.finish")}</button>
        </div>
      </div>
    );
  }

  const grid = search.trim() ? results ?? [] : popular ?? [];

  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col">
      <PageHeader right={<button onClick={() => finish()} className="text-sm text-muted">{t("common.skip")}</button>} />
      <div className="flex-1 px-5 pt-4">
        <h1 className="page-title text-[28px] leading-tight">{t("onboarding.title")}</h1>
        <p className="mt-2 text-white/70">{t("onboarding.subtitle")}</p>

        {connections?.bank.enabled && (
        <Link
          to="/settings/connections"
          onClick={() => markOnboarded()}
          className="card mt-6 flex items-center gap-3 border-accent/40 p-4"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent-soft">
            <Icon name="bank" className="h-6 w-6" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">{t("onboarding.bankCta")}</span>
            <span className="block text-xs text-muted">{t("onboarding.bankCtaSub")}</span>
          </span>
          <Icon name="chevron" className="h-5 w-5 text-muted" />
        </Link>
        )}

        <div className="relative mt-4">
          <Icon name="search" className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
          <input className="input pl-11" placeholder={t("onboarding.search")} value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>

        <ul className="mt-5 grid grid-cols-3 gap-3">
          {grid.map((s) => {
            const on = selected.has(s.id);
            return (
              <li key={s.id}>
                <button
                  onClick={() => toggle(s)}
                  aria-pressed={on}
                  className={`relative flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-2xl border p-2 transition ${
                    on ? "border-accent bg-accent/10" : "border-line bg-card"
                  }`}
                >
                  {on && (
                    <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-accent">
                      <Icon name="check" className="h-3.5 w-3.5" strokeWidth={3} />
                    </span>
                  )}
                  <ServiceLogo name={s.name} src={s.logoUrl} size={48} />
                  <span className="line-clamp-1 text-xs text-white/85">{s.name}</span>
                </button>
              </li>
            );
          })}
          <li>
            <Link
              to="/subscriptions/new"
              onClick={() => markOnboarded()}
              className="flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-2xl border border-line bg-card text-white/80"
            >
              <Icon name="plus" className="h-8 w-8" strokeWidth={1.5} />
              <span className="text-xs">{t("onboarding.other")}</span>
            </Link>
          </li>
        </ul>
      </div>

      <div className="sticky bottom-0 bg-gradient-to-t from-ink via-ink/95 to-transparent px-5 pb-8 pt-6">
        <button className="btn-primary flex items-center justify-center gap-2" disabled={selected.size === 0} onClick={goDetails}>
          {t("common.next")}
          {selected.size > 0 && <span className="text-white/70">· {t("onboarding.selected", { count: selected.size })}</span>}
          <Icon name="arrowRight" className="h-5 w-5" />
        </button>
        <div className="mt-4 flex justify-center gap-1.5">
          <span className="h-1.5 w-6 rounded-full bg-accent" />
          <span className="h-1.5 w-4 rounded-full bg-line" />
        </div>
      </div>
    </div>
  );
}
