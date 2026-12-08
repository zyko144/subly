import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import {
  BILLING_CYCLES,
  CATEGORIES,
  CURRENCIES,
  STATUSES,
  type BillingCycle,
  type CatalogService,
  type Category,
  type SubscriptionStatus,
} from "@subly/shared";
import Icon from "../components/Icon";
import PageHeader from "../components/PageHeader";
import ServiceLogo from "../components/ServiceLogo";
import Spinner from "../components/Spinner";
import { ApiRequestError } from "../lib/api";
import { defaultNextDate, formatLongDate, formatMoney, parseAmount } from "../lib/format";
import { useCatalog, useCatalogMap, useDeleteSubscription, useMe, useSaveSubscription, useSubscription } from "../lib/queries";
import PriceHistory from "../components/PriceHistory";

interface FormState {
  catalogId: number | null;
  name: string;
  amount: string;
  currency: string;
  billingCycle: BillingCycle;
  nextBillingDate: string;
  hasTrial: boolean;
  trialEndsOn: string;
  category: Category;
  paymentMethod: string;
  remindDaysBefore: number;
  status: SubscriptionStatus;
  notes: string;
}

const REMIND_OPTIONS = [0, 1, 3, 7];
const control = "rounded-lg border border-line bg-raised px-3 py-2 text-right text-white outline-none focus:border-accent";

function Field({ label, children, htmlFor }: { label: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="flex min-h-[52px] items-center justify-between gap-3 py-2">
      <label htmlFor={htmlFor} className="text-white/85">{label}</label>
      {children}
    </div>
  );
}

export default function SubscriptionForm() {
  const { id } = useParams();
  const isEdit = !!id;
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: me } = useMe();
  const { data: existing, isLoading } = useSubscription(id);
  const { data: catalogMap } = useCatalogMap();
  const save = useSaveSubscription(id);
  const remove = useDeleteSubscription();

  const [search, setSearch] = useState("");
  const { data: results } = useCatalog(search);
  const [amountError, setAmountError] = useState(false);
  const [form, setForm] = useState<FormState | null>(null);

  const blank = (patch: Partial<FormState>): FormState => ({
    catalogId: null,
    name: "",
    amount: "",
    currency: me?.baseCurrency ?? "EUR",
    billingCycle: "monthly",
    nextBillingDate: defaultNextDate("monthly"),
    hasTrial: false,
    trialEndsOn: "",
    category: "other",
    paymentMethod: "",
    remindDaysBefore: me?.defaultRemindDays ?? 3,
    status: "active",
    notes: "",
    ...patch,
  });

  useEffect(() => {
    if (!existing) return;
    setForm({
      catalogId: existing.catalogId,
      name: existing.name,
      amount: (existing.amountCents / 100).toFixed(2).replace(".", ","),
      currency: existing.currency,
      billingCycle: existing.billingCycle,
      nextBillingDate: existing.nextBillingDate,
      hasTrial: !!existing.trialEndsOn,
      trialEndsOn: existing.trialEndsOn ?? "",
      category: existing.category,
      paymentMethod: existing.paymentMethod ?? "",
      remindDaysBefore: existing.remindDaysBefore,
      status: existing.status,
      notes: existing.notes ?? "",
    });
  }, [existing]);

  const pick = (s: CatalogService | null) => {
    setForm(
      blank(
        s
          ? {
              catalogId: s.id,
              name: s.name,
              category: s.category,
              billingCycle: s.defaultCycle ?? "monthly",
              nextBillingDate: defaultNextDate(s.defaultCycle ?? "monthly"),
              amount: s.defaultAmountCents != null ? (s.defaultAmountCents / 100).toFixed(2).replace(".", ",") : "",
            }
          : { name: search.trim() },
      ),
    );
  };

  if (isEdit && (isLoading || !form)) return <Spinner full />;

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => (f ? { ...f, [key]: value } : f));
  const service = form?.catalogId ? catalogMap?.get(form.catalogId) : undefined;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const amountCents = parseAmount(form.amount);
    if (amountCents === null || !form.amount) {
      setAmountError(true);
      return;
    }
    setAmountError(false);
    save.mutate(
      {
        catalogId: form.catalogId,
        name: form.name,
        amountCents,
        currency: form.currency as (typeof CURRENCIES)[number],
        billingCycle: form.billingCycle,
        nextBillingDate: form.nextBillingDate,
        trialEndsOn: form.hasTrial && form.trialEndsOn ? form.trialEndsOn : null,
        category: form.category,
        paymentMethod: form.paymentMethod || null,
        remindDaysBefore: form.remindDaysBefore,
        status: form.status,
        notes: form.notes || null,
      },
      { onSuccess: () => (isEdit ? navigate(-1) : navigate("/subscriptions")) },
    );
  };

  const onDelete = () => {
    if (!id || !window.confirm(t("form.confirmDelete"))) return;
    remove.mutate(id, { onSuccess: () => navigate("/subscriptions", { replace: true }) });
  };

  const errorCode = save.error instanceof ApiRequestError ? save.error.code : save.error ? "generic" : null;
  const showResults = !isEdit && search.trim().length > 0 && (!form || form.name !== search.trim());

  return (
    <div className="mx-auto max-w-lg">
      <PageHeader title={isEdit ? t("form.editTitle") : t("form.newTitle")} />

      <div className="px-5 pt-4">
        {!isEdit && (
          <div className="relative">
            <Icon name="search" className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
            <input
              autoFocus={!form}
              className="input pl-11 pr-11"
              placeholder={t("form.searchCatalog")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted" aria-label="Clear">
                <Icon name="close" className="h-5 w-5" />
              </button>
            )}
          </div>
        )}

        {showResults && (
          <ul className="mt-3 space-y-2">
            {(results ?? []).map((s) => (
              <li key={s.id}>
                <button onClick={() => { pick(s); setSearch(s.name); }} className="card flex w-full items-center gap-3 p-3 text-left">
                  <ServiceLogo name={s.name} src={s.logoUrl} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{s.name}</span>
                    {s.defaultAmountCents != null && (
                      <span className="block text-xs text-muted">
                        {t("form.fromPrice", { price: formatMoney(s.defaultAmountCents, "EUR") })} {t(`cycleShort.${s.defaultCycle ?? "monthly"}`)}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            ))}
            <li>
              <button onClick={() => pick(null)} className="btn-ghost text-left">{t("form.custom", { name: search.trim() })}</button>
            </li>
          </ul>
        )}
      </div>

      {form && !showResults && (
        <form onSubmit={submit} className="px-5 pb-8">
          <div className="card mt-3 flex items-center gap-3 border-accent/40 p-4">
            <ServiceLogo name={form.name || "?"} src={service?.logoUrl} size={52} />
            <div className="min-w-0 flex-1">
              {service ? (
                <>
                  <p className="text-lg font-semibold">{form.name}</p>
                  {service.defaultAmountCents != null && (
                    <p className="text-xs text-muted">
                      {t("form.fromPrice", { price: formatMoney(service.defaultAmountCents, "EUR") })} {t(`cycleShort.${service.defaultCycle ?? "monthly"}`)}
                    </p>
                  )}
                </>
              ) : (
                <input aria-label={t("form.name")} required maxLength={80} className="input py-2" value={form.name} onChange={(e) => set("name", e.target.value)} />
              )}
            </div>
            {service && (
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent">
                <Icon name="check" className="h-4 w-4" strokeWidth={3} />
              </span>
            )}
          </div>

          {existing && existing.source !== "manual" && (
            <div className="mt-3 flex items-start gap-3 rounded-xl border border-accent/30 bg-accent/10 p-3 text-sm">
              <Icon name="shield" className="mt-0.5 h-5 w-5 shrink-0 text-accent-soft" strokeWidth={2} />
              <div>
                <p className="font-medium">{existing.source === "bank" ? t("form.syncedBank") : t("form.syncedSpotify")}</p>
                {existing.lastChargeDate && <p className="text-muted">{t("form.lastCharge", { date: formatLongDate(existing.lastChargeDate) })}</p>}
              </div>
            </div>
          )}
          {existing?.cancelDetectedAt && existing.status === "cancelled" && (
            <p className="mt-3 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {t("form.cancelDetectedOn", { date: formatLongDate(existing.cancelDetectedAt.slice(0, 10)) })}
            </p>
          )}

          <h2 className="mb-1 mt-6 text-lg font-semibold">{t("form.details")}</h2>
          <div className="divide-y divide-line">
            <Field label={t("form.amount")} htmlFor="amount">
              <div className="flex items-center gap-2">
                <input
                  id="amount"
                  inputMode="decimal"
                  placeholder="9,99"
                  className={`${control} w-28 ${amountError ? "border-red-400" : ""}`}
                  value={form.amount}
                  onChange={(e) => set("amount", e.target.value)}
                />
                <select aria-label={t("form.currency")} className={`${control} w-[84px]`} value={form.currency} onChange={(e) => set("currency", e.target.value)}>
                  {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
            </Field>
            {amountError && <p className="pb-2 text-right text-xs text-red-300">{t("form.invalidAmount")}</p>}

            <Field label={t("form.cycle")} htmlFor="cycle">
              <select id="cycle" className={`${control} w-44`} value={form.billingCycle} onChange={(e) => set("billingCycle", e.target.value as BillingCycle)}>
                {BILLING_CYCLES.map((c) => <option key={c} value={c}>{t(`cycle.${c}`)}</option>)}
              </select>
            </Field>

            <Field label={t("form.nextDate")} htmlFor="next">
              <input id="next" type="date" required className={`${control} w-44`} value={form.nextBillingDate} onChange={(e) => set("nextBillingDate", e.target.value)} />
            </Field>

            <Field label={t("form.category")} htmlFor="category">
              <select id="category" className={`${control} w-44`} value={form.category} onChange={(e) => set("category", e.target.value as Category)}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{t(`category.${c}`)}</option>)}
              </select>
            </Field>

            <Field label={t("form.trialToggle")}>
              <button
                type="button"
                role="switch"
                aria-checked={form.hasTrial}
                onClick={() => set("hasTrial", !form.hasTrial)}
                className={`relative h-7 w-12 rounded-full transition ${form.hasTrial ? "bg-accent" : "bg-line"}`}
              >
                <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${form.hasTrial ? "left-6" : "left-1"}`} />
              </button>
            </Field>
            {form.hasTrial && (
              <Field label={t("form.trial")} htmlFor="trial">
                <input id="trial" type="date" required className={`${control} w-44`} value={form.trialEndsOn} onChange={(e) => set("trialEndsOn", e.target.value)} />
              </Field>
            )}

            <Field label={t("form.remind")} htmlFor="remind">
              <select id="remind" className={`${control} w-36`} value={form.remindDaysBefore} onChange={(e) => set("remindDaysBefore", Number(e.target.value))}>
                {REMIND_OPTIONS.map((d) => (
                  <option key={d} value={d}>{d === 0 ? t("form.remindSameDay") : t("form.remindDays", { count: d })}</option>
                ))}
              </select>
            </Field>

            <Field label={t("form.paymentMethod")} htmlFor="payment">
              <input id="payment" maxLength={60} className={`${control} w-44`} placeholder={t("form.paymentPlaceholder")} value={form.paymentMethod} onChange={(e) => set("paymentMethod", e.target.value)} />
            </Field>

            {isEdit && (
              <div className="py-3">
                <span className="mb-2 block text-white/85">{t("form.status")}</span>
                <div className="grid grid-cols-3 gap-2">
                  {STATUSES.map((s) => (
                    <button type="button" key={s} onClick={() => set("status", s)} className={`chip text-center ${form.status === s ? "chip-active" : ""}`}>
                      {t(`status.${s}`)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {isEdit && id && <PriceHistory subscriptionId={id} premium={me?.plan === "premium"} />}

          {isEdit && service?.cancelUrl && form.status === "active" && (
            <div className="mt-5 space-y-2">
              <a href={service.cancelUrl} target="_blank" rel="noreferrer" className="btn-ghost flex items-center justify-center gap-2 text-red-300">
                {t("form.cancelOnService", { name: service.name })} ↗
              </a>
              <p className="text-xs text-muted">{t("form.cancelHint")}</p>
            </div>
          )}

          {errorCode && (
            <p className="mt-4 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">{t(`errors.${errorCode}`, { defaultValue: t("errors.generic") })}</p>
          )}

          <div className="mt-6 space-y-3">
            <button type="submit" className="btn-primary" disabled={save.isPending}>{isEdit ? t("form.save") : t("form.add")}</button>
            {isEdit && (
              <button type="button" onClick={onDelete} className="w-full py-2 text-sm text-red-400" disabled={remove.isPending}>
                {t("form.delete")}
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
