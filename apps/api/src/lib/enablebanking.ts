import jwt from "jsonwebtoken";
import { env } from "./env.js";
import { HttpError } from "./errors.js";

/** Minimal Enable Banking client (https://enablebanking.com/docs/api/reference/). */
const BASE = "https://api.enablebanking.com";

export const bankEnabled = () => !!(env.ENABLE_BANKING_APP_ID && env.ENABLE_BANKING_PRIVATE_KEY);

function token(): string {
  if (!bankEnabled()) throw new HttpError(503, "BANK_DISABLED", "Bank connection is not configured");
  const now = Math.floor(Date.now() / 1000);
  // RS256, kid = application id, at most 24 h of validity.
  return jwt.sign({ iss: "enablebanking.com", aud: "api.enablebanking.com", iat: now, exp: now + 3600 }, env.ENABLE_BANKING_PRIVATE_KEY!.replace(/\\n/g, "\n"), {
    algorithm: "RS256",
    header: { alg: "RS256", typ: "JWT", kid: env.ENABLE_BANKING_APP_ID! },
  });
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20_000),
  });
  const text = await res.text();
  if (!res.ok) throw new HttpError(502, "BANK_PROVIDER_ERROR", `Enable Banking ${res.status}: ${text.slice(0, 300)}`);
  return (text ? JSON.parse(text) : {}) as T;
}

export interface Aspsp {
  name: string;
  country: string;
  logo?: string;
  maximum_consent_validity?: number; // seconds
  psu_types?: string[];
}

export interface EbAccount {
  uid: string;
  name?: string;
  currency?: string;
  account_id?: { iban?: string };
}

export interface EbTransaction {
  entry_reference?: string;
  transaction_id?: string;
  transaction_amount: { amount: string; currency: string };
  credit_debit_indicator: "DBIT" | "CRDT";
  status?: string;
  booking_date?: string;
  value_date?: string;
  transaction_date?: string;
  creditor?: { name?: string };
  remittance_information?: string[];
}

export const listBanks = (country: string) =>
  call<{ aspsps: Aspsp[] }>("GET", `/aspsps?country=${encodeURIComponent(country)}&psu_type=personal&service=AIS`).then((r) => r.aspsps);

export const startAuth = (p: { bankName: string; country: string; state: string; redirectUrl: string; validUntil: Date }) =>
  call<{ url: string; authorization_id: string }>("POST", "/auth", {
    access: { valid_until: p.validUntil.toISOString() },
    aspsp: { name: p.bankName, country: p.country },
    state: p.state,
    redirect_url: p.redirectUrl,
    psu_type: "personal",
  });

export const createSession = (code: string) =>
  call<{ session_id: string; accounts: EbAccount[]; access: { valid_until: string } }>("POST", "/sessions", { code });

export const deleteSession = (sessionId: string) => call<unknown>("DELETE", `/sessions/${encodeURIComponent(sessionId)}`);

/** All transactions since `dateFrom`, following continuation keys (bounded). */
export async function listTransactions(accountUid: string, dateFrom: string): Promise<EbTransaction[]> {
  const all: EbTransaction[] = [];
  let key: string | undefined;
  for (let page = 0; page < 30; page++) {
    const qs = new URLSearchParams({ date_from: dateFrom, ...(key ? { continuation_key: key } : {}) });
    const r = await call<{ transactions: EbTransaction[]; continuation_key?: string | null }>(
      "GET",
      `/accounts/${encodeURIComponent(accountUid)}/transactions?${qs}`,
    );
    all.push(...(r.transactions ?? []));
    if (!r.continuation_key) break;
    key = r.continuation_key;
  }
  return all;
}
