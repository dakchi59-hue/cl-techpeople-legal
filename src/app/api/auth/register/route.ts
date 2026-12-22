import { NextResponse } from "next/server";
import { issueConfirmation } from "@/lib/auth-mail";
import { ensureProfile } from "@/lib/profile";
import { hashPassword } from "@/lib/password";
import { ensureBootstrapAdmin } from "@/lib/session";
import { sql } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/origin";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 403 });
  }
  await ensureBootstrapAdmin();
  const body = (await request.json()) as { email?: string; password?: string; weiter?: string };
  const email = body.email?.trim().toLowerCase() ?? "";
  const password = body.password ?? "";
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Bitte geben Sie eine gültige E-Mail-Adresse an." }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json({ error: "Das Passwort muss mindestens 8 Zeichen haben." }, { status: 400 });
  }
  const existing = await sql("select id from users where email = $1", [email]);
  if (existing[0]) {
    return NextResponse.json({ error: "Diese E-Mail-Adresse ist bereits registriert." }, { status: 409 });
  }
  const rows = await sql<{ id: number }>(
    `insert into users (email, password_hash, role)
     values ($1, $2, 'user') returning id`,
    [email, hashPassword(password)],
  );
  const userId = Number(rows[0]?.id);
  await ensureProfile(userId);
  const mail = await issueConfirmation(request, userId, email, body.weiter);
  return NextResponse.json({ ok: true, ...mail });
}
