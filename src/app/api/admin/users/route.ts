import { NextResponse } from "next/server";
import { isOwner } from "@/lib/admin";
import { issueConfirmation } from "@/lib/auth-mail";
import { hashPassword } from "@/lib/password";
import { ensureProfile } from "@/lib/profile";
import { sql } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/origin";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 403 });
  }
  if (!(await isOwner())) {
    return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  }
  const body = (await request.json()) as { email?: string; password?: string };
  const email = body.email?.trim().toLowerCase() ?? "";
  const password = body.password ?? "";
  if (!EMAIL_RE.test(email) || password.length < 8) {
    return NextResponse.json(
      { error: "E-Mail und ein Passwort mit mindestens 8 Zeichen sind erforderlich." },
      { status: 400 },
    );
  }
  const existing = await sql("select id from users where email = $1", [email]);
  if (existing[0]) {
    return NextResponse.json({ error: "Diese E-Mail-Adresse ist bereits registriert." }, { status: 409 });
  }
  const rows = await sql<{ id: number }>(
    `insert into users (email, password_hash, role) values ($1, $2, 'admin') returning id`,
    [email, hashPassword(password)],
  );
  const userId = Number(rows[0]?.id);
  await ensureProfile(userId);
  const mail = await issueConfirmation(request, userId, email);
  return NextResponse.json({ ok: true, ...mail });
}
