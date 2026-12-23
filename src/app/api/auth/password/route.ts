import { NextResponse } from "next/server";
import { hashPassword, verifyPassword } from "@/lib/password";
import { getSessionUser } from "@/lib/session";
import { sql } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/origin";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 403 });
  }
  const user = await getSessionUser();
  if (!user?.confirmed) {
    return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  }
  const body = (await request.json()) as { currentPassword?: string; newPassword?: string };
  const currentPassword = body.currentPassword ?? "";
  const newPassword = body.newPassword ?? "";
  if (newPassword.length < 8) {
    return NextResponse.json({ error: "Das neue Passwort muss mindestens 8 Zeichen haben." }, { status: 400 });
  }
  const rows = await sql<{ password_hash: string }>(
    "select password_hash from users where id = $1",
    [user.id],
  );
  if (!rows[0] || !verifyPassword(currentPassword, rows[0].password_hash)) {
    return NextResponse.json({ error: "Das aktuelle Passwort ist ungültig." }, { status: 401 });
  }
  await sql("update users set password_hash = $1 where id = $2", [
    hashPassword(newPassword),
    user.id,
  ]);
  return NextResponse.json({ ok: true });
}
