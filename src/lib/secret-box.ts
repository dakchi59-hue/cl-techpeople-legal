import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";
import { sessionSecret } from "@/lib/session";

function boxKey(): Buffer {
  return scryptSync(sessionSecret(), "cl-platform-settings", 32);
}

export function encryptSecret(value: string): string {
  if (!value) return "";
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", boxKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptSecret(stored: string): string {
  if (!stored) return "";
  const [ivHex, tagHex, dataHex] = stored.split(":");
  if (!ivHex || !tagHex || !dataHex) return "";
  try {
    const decipher = createDecipheriv("aes-256-gcm", boxKey(), Buffer.from(ivHex, "hex"));
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    return Buffer.concat([
      decipher.update(Buffer.from(dataHex, "hex")),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    return "";
  }
}

export function storedSecretReadable(stored: string): boolean {
  return Boolean(stored) && Boolean(decryptSecret(stored));
}

export function storedSecretUnreadable(stored: string): boolean {
  return Boolean(stored) && !decryptSecret(stored);
}
