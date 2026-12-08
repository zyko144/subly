import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  BankInfo,
  CatalogService,
  ConnectionsState,
  LoginInput,
  PricePoint,
  RegisterInput,
  StatsHistory,
  StatsSummary,
  Subscription,
  SubscriptionInput,
  SubscriptionUpdate,
  UpdateMeInput,
  User,
} from "@subly/shared";
import i18n from "../i18n";
import { api, ApiRequestError, json } from "./api";

export const keys = {
  me: ["me"] as const,
  subs: ["subscriptions"] as const,
  sub: (id: string) => ["subscriptions", id] as const,
  stats: ["stats"] as const,
  catalog: (q: string) => ["catalog", q] as const,
};

export function useMe() {
  return useQuery({
    queryKey: keys.me,
    queryFn: async () => {
      try {
        return (await api<{ user: User }>("/me")).user;
      } catch (e) {
        if (e instanceof ApiRequestError && e.status === 401) return null;
        throw e;
      }
    },
    staleTime: 5 * 60_000,
  });
}

function useAuthMutation<T>(path: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: T) => api<{ user: User }>(path, { method: "POST", body: json(input) }),
    onSuccess: ({ user }) => {
      qc.setQueryData(keys.me, user);
      void i18n.changeLanguage(user.locale);
    },
  });
}

export const useLogin = () => useAuthMutation<LoginInput>("/auth/login");
export const useRegister = () => useAuthMutation<RegisterInput>("/auth/register");

export function useLogout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api<void>("/auth/logout", { method: "POST" }),
    onSettled: () => {
      qc.clear();
      qc.setQueryData(keys.me, null);
    },
  });
}

export function useUpdateMe() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateMeInput) => api<{ user: User }>("/me", { method: "PATCH", body: json(input) }),
    onSuccess: ({ user }) => {
      qc.setQueryData(keys.me, user);
      void qc.invalidateQueries({ queryKey: keys.stats });
    },
  });
}

export function useDeleteAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api<void>("/me", { method: "DELETE" }),
    onSuccess: () => {
      qc.clear();
      qc.setQueryData(keys.me, null);
    },
  });
}

export const useStats = () =>
  useQuery({ queryKey: keys.stats, queryFn: () => api<StatsSummary>("/stats/summary") });

export const useSubscriptions = () =>
  useQuery({
    queryKey: keys.subs,
    queryFn: async () => (await api<{ subscriptions: Subscription[] }>("/subscriptions")).subscriptions,
  });

export const useSubscription = (id: string | undefined) =>
  useQuery({
    queryKey: keys.sub(id ?? ""),
    queryFn: async () => (await api<{ subscription: Subscription }>(`/subscriptions/${id}`)).subscription,
    enabled: !!id,
  });

export const useCatalog = (q: string) =>
  useQuery({
    queryKey: keys.catalog(q),
    queryFn: async () =>
      (await api<{ services: CatalogService[] }>(`/catalog?q=${encodeURIComponent(q)}`)).services,
    enabled: q.trim().length > 0,
    staleTime: 60 * 60_000,
  });

export const useHistory = () =>
  useQuery({ queryKey: [...keys.stats, "history"], queryFn: () => api<StatsHistory>("/stats/history?months=6") });

export const usePopularCatalog = () =>
  useQuery({
    queryKey: ["catalog", "__popular"],
    queryFn: async () => (await api<{ services: CatalogService[] }>("/catalog?popular=1")).services,
    staleTime: 24 * 60 * 60_000,
  });

export function useBulkCreate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (subscriptions: SubscriptionInput[]) =>
      api<{ subscriptions: Subscription[] }>("/subscriptions/bulk", { method: "POST", body: json({ subscriptions }) }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: keys.subs });
      void qc.invalidateQueries({ queryKey: keys.stats });
    },
  });
}

export const useBillingConfig = () =>
  useQuery({ queryKey: ["billing", "config"], queryFn: () => api<{ enabled: boolean }>("/billing/config"), staleTime: 10 * 60_000 });

/** Starts Stripe Checkout and leaves the app for the hosted payment page. */
export const useCheckout = () =>
  useMutation({
    mutationFn: (interval: "monthly" | "yearly") =>
      api<{ url: string }>("/billing/checkout", { method: "POST", body: json({ interval }) }),
    onSuccess: ({ url }) => window.location.assign(url),
  });

export const useBillingPortal = () =>
  useMutation({
    mutationFn: () => api<{ url: string }>("/billing/portal", { method: "POST" }),
    onSuccess: ({ url }) => window.location.assign(url),
  });

export const usePriceHistory = (id: string | undefined, enabled: boolean) =>
  useQuery({
    queryKey: ["subscriptions", id ?? "", "price-history"],
    queryFn: () => api<{ currency: string; history: PricePoint[] }>(`/subscriptions/${id}/price-history`),
    enabled: !!id && enabled,
  });

export const useConnections = () =>
  useQuery({ queryKey: ["connections"], queryFn: () => api<ConnectionsState>("/connections") });

export const useBanks = (enabled: boolean) =>
  useQuery({
    queryKey: ["connections", "banks", "FR"],
    queryFn: async () => (await api<{ banks: BankInfo[] }>("/connections/banks?country=FR")).banks,
    enabled,
    staleTime: 6 * 3600_000,
  });

/** Starts a bank or Spotify link and leaves the app for the provider's page. */
export const useStartLink = () =>
  useMutation({
    mutationFn: (p: { kind: "bank"; bankName: string } | { kind: "spotify" }) =>
      p.kind === "bank"
        ? api<{ url: string }>("/connections/bank", { method: "POST", body: json({ bankName: p.bankName, country: "FR" }) })
        : api<{ url: string }>("/connections/spotify", { method: "POST" }),
    onSuccess: ({ url }) => window.location.assign(url),
  });

export function useConnectionAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: { path: string; method: "POST" | "DELETE" }) => api<unknown>(`/connections${p.path}`, { method: p.method }),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ["connections"] });
      void qc.invalidateQueries({ queryKey: keys.subs });
      void qc.invalidateQueries({ queryKey: keys.stats });
    },
  });
}

/** Full catalog indexed by id, used to show logos next to subscriptions. */
export const useCatalogMap = () =>
  useQuery({
    queryKey: ["catalog", "__all"],
    queryFn: async () => {
      const { services } = await api<{ services: CatalogService[] }>("/catalog");
      return new Map(services.map((s) => [s.id, s]));
    },
    staleTime: 24 * 60 * 60_000,
  });

export function useSaveSubscription(id?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: SubscriptionInput | SubscriptionUpdate) =>
      id
        ? api<{ subscription: Subscription }>(`/subscriptions/${id}`, { method: "PATCH", body: json(input) })
        : api<{ subscription: Subscription }>("/subscriptions", { method: "POST", body: json(input) }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: keys.subs });
      void qc.invalidateQueries({ queryKey: keys.stats });
    },
  });
}

export function useDeleteSubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<void>(`/subscriptions/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: keys.subs });
      void qc.invalidateQueries({ queryKey: keys.stats });
    },
  });
}
