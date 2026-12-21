import { NextResponse } from "next/server";
import { verifyPassword } from "@/lib/password";
import {
  SESSION_COOKIE,
  createSessionValue,
  ensureBootstrapAdmin,
  sessionCookieOptions,
} from "@/lib/session";
import { sql } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/origin";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 403 });
  }
  await ensureBootstrapAdmin();
  const body = (await request.json()) as { email?: string; password?: string };
  const email = body.email?.trim().toLowerCase() ?? "";
  const password = body.password ?? "";
  const rows = await sql<{
    id: number;
    password_hash: string;
    role: string;
    email_confirmed_at: string | null;
  }>("select id, password_hash, role, email_confirmed_at from users where email = $1", [email]);
  const user = rows[0];
  if (!user || !verifyPassword(password, user.password_hash)) {
    return NextResponse.json({ error: "E-Mail oder Passwort ist ungültig." }, { status: 401 });
  }
  const response = NextResponse.json({
    ok: true,
    role: user.role,
    confirmed: Boolean(user.email_confirmed_at),
  });
  response.cookies.set(SESSION_COOKIE, createSessionValue(Number(user.id)), sessionCookieOptions());
  return response;
}
