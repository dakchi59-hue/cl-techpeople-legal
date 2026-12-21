import { NextResponse } from "next/server";
import { isOwner } from "@/lib/admin";
import { listJobAds } from "@/lib/jobs-db";
import { sql } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/origin";

function clean(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function GET() {
  return NextResponse.json({ items: await listJobAds() });
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 403 });
  }
  if (!(await isOwner())) {
    return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  }
  const body = (await request.json()) as Record<string, unknown>;
  const title = clean(body.title, 200);
  if (!title) {
    return NextResponse.json({ error: "Titel ist erforderlich." }, { status: 400 });
  }
  const rows = await sql<{ id: number }>(
    `insert into job_ads (title, location, employment_type, focus, summary, description)
     values ($1,$2,$3,$4,$5,$6) returning id`,
    [
      title,
      clean(body.location, 160),
      clean(body.employmentType, 80),
      clean(body.focus, 120),
      clean(body.summary, 500),
      clean(body.description, 8000),
    ],
  );
  return NextResponse.json({ ok: true, id: rows[0]?.id });
}
