import { NextResponse } from "next/server";
import { isOwner } from "@/lib/admin";
import { uniqueSlug } from "@/lib/catalog";
import { sql } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/origin";

function clean(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: Request, context: RouteContext) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 403 });
  }
  if (!(await isOwner())) {
    return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  }
  const { id } = await context.params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId)) {
    return NextResponse.json({ error: "Ungültige ID." }, { status: 400 });
  }
  const body = (await request.json()) as Record<string, unknown>;
  const title = clean(body.title, 200);
  const summary = clean(body.summary, 500);
  const text = clean(body.body, 8000);
  const place = clean(body.place, 160);
  const eventDate = clean(body.eventDate, 40);
  const slug = await uniqueSlug("trainings", clean(body.slug, 80) || title, numericId);
  if (!title || !summary || !slug) {
    return NextResponse.json({ error: "Ungültige Angaben." }, { status: 400 });
  }
  await sql(
    `update trainings
     set slug = $1, title = $2, summary = $3, body = $4, place = $5, event_date = $6, updated_at = now()
     where id = $7`,
    [slug, title, summary, text, place, eventDate, numericId],
  );
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request, context: RouteContext) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 403 });
  }
  if (!(await isOwner())) {
    return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  }
  const { id } = await context.params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId)) {
    return NextResponse.json({ error: "Ungültige ID." }, { status: 400 });
  }
  await sql("delete from trainings where id = $1", [numericId]);
  return NextResponse.json({ ok: true });
}
