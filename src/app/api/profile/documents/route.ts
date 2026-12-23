import { NextResponse } from "next/server";
import { applyCvParse } from "@/lib/cv-apply";
import { loadProfile } from "@/lib/profile";
import { getSessionUser } from "@/lib/session";
import { sql } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/origin";

const MAX_BYTES = 5 * 1024 * 1024;

function allowed(kind: string, filename: string): boolean {
  const lower = filename.toLowerCase();
  if (kind === "cv") return /\.(pdf|docx|txt)$/.test(lower);
  return /\.(pdf|docx|txt|jpg|jpeg|png)$/.test(lower);
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 403 });
  }
  const user = await getSessionUser();
  if (!user?.confirmed) {
    return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  }
  const form = await request.formData();
  const kind = String(form.get("kind") ?? "");
  const title = String(form.get("title") ?? "").trim().slice(0, 160);
  const description = String(form.get("description") ?? "").trim().slice(0, 500);
  const file = form.get("file");
  if (!["cv", "diplome", "attestations"].includes(kind)) {
    return NextResponse.json({ error: "Ungültiger Dokumenttyp." }, { status: 400 });
  }
  if (!title || !(file instanceof File)) {
    return NextResponse.json({ error: "Titel und Datei sind erforderlich." }, { status: 400 });
  }
  if (!allowed(kind, file.name)) {
    return NextResponse.json({ error: "Dieses Dateiformat ist nicht erlaubt." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Die Datei darf höchstens 5 MB groß sein." }, { status: 400 });
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  if (kind === "cv") {
    await sql("delete from documents where user_id = $1 and kind = 'cv'", [user.id]);
  }
  await sql(
    `insert into documents (user_id, kind, title, description, filename, mime, size_bytes, content)
     values ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [user.id, kind, title, description, file.name.slice(0, 180), file.type || "application/octet-stream", bytes.length, bytes],
  );

  let note = "";
  if (kind === "cv") {
    note = await applyCvParse(user.id, file.name, bytes);
  }
  const bundle = await loadProfile(user.id, user.email);
  return NextResponse.json({ ...bundle, note });
}
