import { useEffect, useState, type FormEvent } from "react";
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
import ServiceLogo from "../components/ServiceLogo";
import Spinner from "../components/Spinner";
import { ApiRequestError } from "../lib/api";
import { parseAmount, todayIso } from "../lib/format";
import { useCatalog, useCatalogMap, useDeleteSubscription, useMe, useSaveSubscription, useSubscription } from "../lib/queries";

interface FormState {
  catalogId: number | null;
  name: string;
  amount: string;
  currency: string;
  billingCycle: BillingCycle;
  nextBillingDate: string;
  trialEndsOn: string;
  category: Category;
  paymentMethod: string;
  remindDaysBefore: number;
  status: SubscriptionStatus;
  notes: string;
}

const REMIND_OPTIONS = [0, 1, 3, 7];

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

  const [picked, setPicked] = useState(isEdit);
  const [search, setSearch] = useState("");
  const { data: results } = useCatalog(search);
  const [amountError, setAmountError] = useState(false);
  const [form, setForm] = useState<FormState>({
    catalogId: null,
    name: "",
    amount: "",
    currency: me?.baseCurrency ?? "EUR",
    billingCycle: "monthly",
    nextBillingDate: todayIso(),
    trialEndsOn: "",
    category: "other",
    paymentMethod: "",
    remindDaysBefore: me?.defaultRemindDays ?? 3,
    status: "active",
    notes: "",
  });

  useEffect(() => {
    if (!existing) return;
    setForm({
      catalogId: existing.catalogId,
      name: existing.name,
      amount: (existing.amountCents / 100).toFixed(2),
      currency: existing.currency,
      billingCycle: existing.billingCycle,
      nextBillingDate: existing.nextBillingDate,
      trialEndsOn: existing.trialEndsOn ?? "",
      category: existing.category,
      paymentMethod: existing.paymentMethod ?? "",
      remindDaysBefore: existing.remindDaysBefore,
      status: existing.status,
      notes: existing.notes ?? "",
    });
  }, [existing]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  const pick = (service: CatalogService | null) => {
    setForm((f) => ({
      ...f,
      catalogId: service?.id ?? null,
      name: service?.name ?? search.trim(),
      category: service?.category ?? f.category,
    }));
    setPicked(true);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const amountCents = parseAmount(form.amount);
    if (amountCents === null) {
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
        trialEndsOn: form.trialEndsOn || null,
        category: form.category,
        paymentMethod: form.paymentMethod || null,
        remindDaysBefore: form.remindDaysBefore,
        status: form.status,
        notes: form.notes || null,
      },
      { onSuccess: () => navigate("/subscriptions") },
    );
  };

  const onDelete = () => {
    if (!id || !window.confirm(t("form.confirmDelete"))) return;
    remove.mutate(id, { onSuccess: () => navigate("/subscriptions") });
  };

  if (isEdit && isLoading) return <Spinner full />;

  // Step 1 (new only): pick from catalog or type a custom name.
  if (!picked) {
    return (
      <div className="px-5 pt-8">
        <h1 className="mb-5 text-2xl font-bold">{t("form.newTitle")}</h1>
        <input autoFocus className="input mb-4" placeholder={t("form.searchCatalog")} value={search} onChange={(e) => setSearch(e.target.value)} />
        <ul className="space-y-2">
          {(results ?? []).map((s) => (
            <li key={s.id}>
              <button onClick={() => pick(s)} className="card flex w-full items-center gap-3 p-3 text-left">
                <ServiceLogo name={s.name} src={s.logoUrl} />
                <span className="flex-1 font-medium">{s.name}</span>
                <span className="text-xs text-white/40">{t(`category.${s.category}`)}</span>
              </button>
            </li>
          ))}
          {search.trim() && (
            <li>
              <button onClick={() => pick(null)} className="btn-ghost text-left">
                {t("form.custom", { name: search.trim() })}
              </button>
            </li>
          )}
        </ul>
      </div>
    );
  }

  const service = form.catalogId ? catalogMap?.get(form.catalogId) : undefined;
  const errorCode = save.error instanceof ApiRequestError ? save.error.code : save.error ? "generic" : null;

  return (
    <form onSubmit={submit} className="space-y-5 px-5 pt-8">
      <div className="flex items-center gap-3">
        <ServiceLogo name={form.name || "?"} src={service?.logoUrl} size={48} />
        <h1 className="text-2xl font-bold">{isEdit ? t("form.editTitle") : t("form.newTitle")}</h1>
      </div>

      <div>
        <label className="label" htmlFor="name">{t("form.name")}</label>
        <input id="name" required maxLength={80} className="input" value={form.name} onChange={(e) => set("name", e.target.value)} />
      </div>

      <div className="grid grid-cols-[1fr_auto] gap-3">
        <div>
          <label className="label" htmlFor="amount">{t("form.amount")}</label>
          <input
            id="amount"
            required
            inputMode="decimal"
            placeholder="9,99"
            className={`input ${amountError ? "border-red-400" : ""}`}
            value={form.amount}
            onChange={(e) => set("amount", e.target.value)}
          />
          {amountError && <p className="mt-1 text-xs text-red-300">{t("form.invalidAmount")}</p>}
        </div>
        <div>
          <label className="label" htmlFor="currency">{t("form.currency")}</label>
          <select id="currency" className="input" value={form.currency} onChange={(e) => set("currency", e.target.value)}>
            {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      </div>

      <div>
        <span className="label">{t("form.cycle")}</span>
        <div className="grid grid-cols-4 gap-2">
          {BILLING_CYCLES.map((c) => (
            <button type="button" key={c} onClick={() => set("billingCycle", c)} className={`chip text-center ${form.billingCycle === c ? "chip-active" : ""}`}>
              {t(`cycle.${c}`)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="next">{t("form.nextDate")}</label>
          <input id="next" type="date" required className="input" value={form.nextBillingDate} onChange={(e) => set("nextBillingDate", e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="trial">{t("form.trial")}</label>
          <input id="trial" type="date" className="input" value={form.trialEndsOn} onChange={(e) => set("trialEndsOn", e.target.value)} />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="category">{t("form.category")}</label>
        <select id="category" className="input" value={form.category} onChange={(e) => set("category", e.target.value as Category)}>
          {CATEGORIES.map((c) => <option key={c} value={c}>{t(`category.${c}`)}</option>)}
        </select>
      </div>

      <div>
        <span className="label">{t("form.remind")}</span>
        <div className="flex gap-2 overflow-x-auto">
          {REMIND_OPTIONS.map((d) => (
            <button type="button" key={d} onClick={() => set("remindDaysBefore", d)} className={`chip ${form.remindDaysBefore === d ? "chip-active" : ""}`}>
              {d === 0 ? t("form.remindSameDay") : t("form.remindDays", { count: d })}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="label" htmlFor="payment">{t("form.paymentMethod")}</label>
        <input id="payment" maxLength={60} className="input" placeholder={t("form.paymentPlaceholder")} value={form.paymentMethod} onChange={(e) => set("paymentMethod", e.target.value)} />
      </div>

      {isEdit && (
        <div>
          <span className="label">{t("form.status")}</span>
          <div className="grid grid-cols-3 gap-2">
            {STATUSES.map((s) => (
              <button type="button" key={s} onClick={() => set("status", s)} className={`chip text-center ${form.status === s ? "chip-active" : ""}`}>
                {t(`status.${s}`)}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <label className="label" htmlFor="notes">{t("form.notes")}</label>
        <textarea id="notes" rows={2} maxLength={500} className="input" value={form.notes} onChange={(e) => set("notes", e.target.value)} />
      </div>

      {service?.cancelUrl && (
        <a href={service.cancelUrl} target="_blank" rel="noreferrer" className="block text-sm text-accent-soft underline">
          {t("form.cancelLink")} ↗
        </a>
      )}

      {errorCode && (
        <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {t(`errors.${errorCode}`, { defaultValue: t("errors.generic") })}
        </p>
      )}

      <div className="space-y-3 pb-4">
        <button type="submit" className="btn-primary" disabled={save.isPending}>{t("form.save")}</button>
        {isEdit && (
          <button type="button" onClick={onDelete} className="btn-ghost text-red-300" disabled={remove.isPending}>
            {t("form.delete")}
          </button>
        )}
      </div>
    </form>
  );
}
