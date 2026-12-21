import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const OWNER_COOKIE = "cl_owner";

export function adminSecret(): string {
  return process.env.ADMIN_SECRET?.trim() ?? "";
}

/** Local unpublished runs have no ADMIN_SECRET on this VM. */
export function isLocalOwnerFallback(): boolean {
  return (process.env.CURSOR_APP_ID?.trim() ?? "") === "" && adminSecret() === "";
}

function ownerToken(secret: string): string {
  return createHmac("sha256", secret).update("cl-technology-owner").digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function verifyAdminSecret(candidate: string): boolean {
  const secret = adminSecret();
  if (!secret || !candidate) return false;
  return safeEqual(candidate, secret);
}

export async function isOwner(): Promise<boolean> {
  if (isLocalOwnerFallback()) return true;
  const secret = adminSecret();
  if (!secret) return false;
  const jar = await cookies();
  const token = jar.get(OWNER_COOKIE)?.value ?? "";
  return safeEqual(token, ownerToken(secret));
}

export function ownerCookieValue(): string | null {
  const secret = adminSecret();
  if (!secret) return null;
  return ownerToken(secret);
}
