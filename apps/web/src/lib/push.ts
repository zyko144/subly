import { api, json } from "./api";

export type PushState = "unsupported" | "disabled" | "denied" | "off" | "on";

export const pushSupported = () =>
  typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

const urlBase64ToUint8Array = (base64: string) => {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

async function registration() {
  return navigator.serviceWorker.ready;
}

/** Current state of push for this browser and this server. */
export async function getPushState(): Promise<PushState> {
  if (!pushSupported()) return "unsupported";
  const { enabled } = await api<{ enabled: boolean }>("/push/public-key");
  if (!enabled) return "disabled";
  if (Notification.permission === "denied") return "denied";
  const sub = await (await registration()).pushManager.getSubscription();
  return sub ? "on" : "off";
}

/** Asks for permission, subscribes this browser and registers it with the API. */
export async function enablePush(): Promise<PushState> {
  if (!pushSupported()) return "unsupported";
  const { enabled, publicKey } = await api<{ enabled: boolean; publicKey: string | null }>("/push/public-key");
  if (!enabled || !publicKey) return "disabled";
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return permission === "denied" ? "denied" : "off";

  const reg = await registration();
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey) }));
  await api<void>("/push/subscribe", { method: "POST", body: json(sub.toJSON()) });
  return "on";
}

export async function disablePush(): Promise<PushState> {
  if (!pushSupported()) return "unsupported";
  const sub = await (await registration()).pushManager.getSubscription();
  if (sub) {
    await api<void>("/push/subscribe", { method: "DELETE", body: json({ endpoint: sub.endpoint }) }).catch(() => {});
    await sub.unsubscribe();
  }
  return "off";
}

export const sendTestPush = () => api<{ delivered: number }>("/push/test", { method: "POST" });
