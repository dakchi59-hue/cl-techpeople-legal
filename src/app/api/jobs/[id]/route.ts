import { NextResponse } from "next/server";
import { isOwner } from "@/lib/admin";
import { sql } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/origin";

type RouteContext = { params: Promise<{ id: string }> };

function clean(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function PUT(request: Request, context: RouteContext) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 403 });
  }
  if (!(await isOwner())) {
    return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  }
  const { id } = await context.params;
  const body = (await request.json()) as Record<string, unknown>;
  const title = clean(body.title, 200);
  if (!title) {
    return NextResponse.json({ error: "Titel ist erforderlich." }, { status: 400 });
  }
  await sql(
    `update job_ads set title=$1, location=$2, employment_type=$3, focus=$4, summary=$5,
     description=$6, updated_at=now() where id=$7`,
    [
      title,
      clean(body.location, 160),
      clean(body.employmentType, 80),
      clean(body.focus, 120),
      clean(body.summary, 500),
      clean(body.description, 8000),
      Number(id),
    ],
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
  await sql("delete from job_ads where id = $1", [Number(id)]);
  return NextResponse.json({ ok: true });
}
