import crypto from "node:crypto";
import { env } from "./env.js";

// AES-256-GCM for third-party tokens stored in the database. Output: base64url(iv).base64url(tag).base64url(data)
const key = crypto.createHash("sha256").update(env.TOKEN_ENCRYPTION_KEY ?? `subly-tokens:${env.JWT_REFRESH_SECRET}`).digest();

export function encrypt(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((b) => b.toString("base64url")).join(".");
}

export function decrypt(payload: string): string {
  const [iv, tag, data] = payload.split(".").map((p) => Buffer.from(p, "base64url"));
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv!);
  decipher.setAuthTag(tag!);
  return Buffer.concat([decipher.update(data!), decipher.final()]).toString("utf8");
}
