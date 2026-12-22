import { NextResponse } from "next/server";
import { safeApplicationReturn, withReturn } from "@/lib/apply-return";
import {
  SESSION_COOKIE,
  createSessionValue,
  sessionCookieOptions,
} from "@/lib/session";
import { sql } from "@/lib/db";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token") ?? "";
  const weiter = safeApplicationReturn(url.searchParams.get("weiter"));
  const rows = await sql<{ user_id: number; expires_at: string; used_at: string | null }>(
    "select user_id, expires_at, used_at from email_tokens where token = $1 and purpose = 'confirm'",
    [token],
  );
  const row = rows[0];
  if (!row || row.used_at || new Date(row.expires_at).getTime() < Date.now()) {
    return new NextResponse(null, {
      status: 303,
      headers: { Location: "/anmelden?fehler=bestaetigung" },
    });
  }
  await sql("update users set email_confirmed_at = now() where id = $1", [row.user_id]);
  await sql("update email_tokens set used_at = now() where token = $1", [token]);
  const response = new NextResponse(null, {
    status: 303,
    headers: { Location: withReturn("/profil", weiter) },
  });
  response.cookies.set(
    SESSION_COOKIE,
    createSessionValue(Number(row.user_id)),
    sessionCookieOptions(),
  );
  return response;
}
