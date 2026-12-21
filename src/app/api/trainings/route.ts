import { NextResponse } from "next/server";
import { isOwner } from "@/lib/admin";
import { listTrainings, uniqueSlug } from "@/lib/catalog";
import { sql } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/origin";

function clean(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function GET() {
  return NextResponse.json({ items: await listTrainings() });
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
  const summary = clean(body.summary, 500);
  const text = clean(body.body, 8000);
  const place = clean(body.place, 160);
  const eventDate = clean(body.eventDate, 40);
  if (!title || !summary) {
    return NextResponse.json(
      { error: "Titel und Kurztext sind erforderlich." },
      { status: 400 },
    );
  }
  const slug = await uniqueSlug("trainings", clean(body.slug, 80) || title);
  const rows = await sql<{ id: number }>(
    `insert into trainings (slug, title, summary, body, place, event_date, sort_order)
     values ($1, $2, $3, $4, $5, $6, coalesce((select max(sort_order) from trainings), 0) + 1)
     returning id`,
    [slug, title, summary, text, place, eventDate],
  );
  return NextResponse.json({ ok: true, id: rows[0]?.id, slug });
}
