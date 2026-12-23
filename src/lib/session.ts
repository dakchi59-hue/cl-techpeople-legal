import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { cookies } from "next/headers";
import { BOOTSTRAP_ADMIN_EMAIL, BOOTSTRAP_ADMIN_PASSWORD_HASH } from "@/lib/admin-account";
import { sql } from "@/lib/db";

const LOCAL_SESSION_SECRET_FILE = path.join(process.cwd(), ".session-secret");

export const SESSION_COOKIE = "cl_session";

export type SessionUser = {
  id: number;
  email: string;
  role: "user" | "admin";
  confirmed: boolean;
};

function readFileExists(): boolean {
  try {
    readFileSync(LOCAL_SESSION_SECRET_FILE);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
    throw error;
  }
}

function readLocalSessionSecret(): string {
  try {
    return readFileSync(LOCAL_SESSION_SECRET_FILE, "utf8").trim();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return "";
    throw error;
  }
}

function loadOrCreateLocalSessionSecret(): string {
  const cache = globalThis as unknown as { clSessionSecret?: string };
  if (cache.clSessionSecret) return cache.clSessionSecret;
  const existing = readLocalSessionSecret();
  if (existing) {
    cache.clSessionSecret = existing;
    return existing;
  }
  const created = randomBytes(32).toString("hex");
  try {
    writeFileSync(LOCAL_SESSION_SECRET_FILE, `${created}\n`, {
      encoding: "utf8",
      mode: 0o600,
      flag: existing === "" && readFileExists() ? "w" : "wx",
    });
    cache.clSessionSecret = created;
    return created;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    const raced = readLocalSessionSecret();
    if (!raced) throw new Error("Local session secret file is empty");
    cache.clSessionSecret = raced;
    return raced;
  }
}

export function sessionSecret(): string {
  const secret = process.env.SESSION_SECRET?.trim() ?? "";
  if (secret) return secret;
  if ((process.env.CURSOR_APP_ID?.trim() ?? "") !== "") {
    throw new Error("SESSION_SECRET is not set");
  }
  return loadOrCreateLocalSessionSecret();
}

function sign(value: string): string {
  return createHmac("sha256", sessionSecret()).update(value).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function createSessionValue(userId: number): string {
  const expires = Date.now() + 1000 * 60 * 60 * 24 * 14;
  const payload = `${userId}.${expires}`;
  return `${payload}.${sign(payload)}`;
}

export function readSessionValue(value: string): number | null {
  const parts = value.split(".");
  if (parts.length !== 3) return null;
  const [id, expires, signature] = parts;
  const payload = `${id}.${expires}`;
  if (!safeEqual(signature, sign(payload))) return null;
  if (Number(expires) < Date.now()) return null;
  const userId = Number(id);
  return Number.isInteger(userId) ? userId : null;
}

export async function ensureBootstrapAdmin(): Promise<void> {
  const existing = await sql<{ id: number }>(
    "select id from users where email = $1",
    [BOOTSTRAP_ADMIN_EMAIL],
  );
  if (existing[0]) return;
  await sql(
    `insert into users (email, password_hash, role, email_confirmed_at)
     values ($1, $2, 'admin', now())
     on conflict (email) do nothing`,
    [BOOTSTRAP_ADMIN_EMAIL, BOOTSTRAP_ADMIN_PASSWORD_HASH],
  );
  const created = await sql<{ id: number }>(
    "select id from users where email = $1",
    [BOOTSTRAP_ADMIN_EMAIL],
  );
  if (created[0]) {
    await sql("insert into profiles (user_id) values ($1) on conflict do nothing", [
      created[0].id,
    ]);
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  await ensureBootstrapAdmin();
  const jar = await cookies();
  const raw = jar.get(SESSION_COOKIE)?.value ?? "";
  const userId = readSessionValue(raw);
  if (!userId) return null;
  const rows = await sql<{
    id: number;
    email: string;
    role: "user" | "admin";
    email_confirmed_at: string | null;
  }>(
    "select id, email, role, email_confirmed_at from users where id = $1",
    [userId],
  );
  const row = rows[0];
  if (!row) return null;
  return {
    id: Number(row.id),
    email: row.email,
    role: row.role,
    confirmed: Boolean(row.email_confirmed_at),
  };
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: process.env.NODE_ENV === "production",
  };
}
