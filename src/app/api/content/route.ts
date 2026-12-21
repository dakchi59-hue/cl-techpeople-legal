import { NextResponse } from "next/server";
import { isOwner } from "@/lib/admin";
import { getContentMap, saveText } from "@/lib/content";
import { contentDefaults } from "@/lib/content-defaults";
import { isSameOriginRequest } from "@/lib/origin";

export async function GET() {
  return NextResponse.json({ content: await getContentMap() });
}

export async function PUT(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 403 });
  }
  if (!(await isOwner())) {
    return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  }

  let body: { key?: string; value?: string };
  try {
    body = (await request.json()) as { key?: string; value?: string };
  } catch {
    return NextResponse.json({ error: "Ungültige Daten." }, { status: 400 });
  }

  const key = typeof body.key === "string" ? body.key.trim() : "";
  const value = typeof body.value === "string" ? body.value.trim() : "";
  if (!key || !(key in contentDefaults)) {
    return NextResponse.json({ error: "Unbekannter Textschlüssel." }, { status: 400 });
  }
  if (!value) {
    return NextResponse.json({ error: "Text darf nicht leer sein." }, { status: 400 });
  }

  await saveText(key, value.slice(0, 8000));
  return NextResponse.json({ ok: true, key, value });
}
