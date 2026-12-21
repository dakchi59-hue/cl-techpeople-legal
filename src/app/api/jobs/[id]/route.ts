import { NextResponse } from "next/server";
import { isOwner } from "@/lib/admin";
import { saveJobAd } from "@/lib/job-save";
import { clean, readWizardInput, validateWizard } from "@/lib/job-wizard";
import { getJobAd } from "@/lib/jobs-db";
import { sql } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/origin";
import { getSessionUser } from "@/lib/session";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  if (!(await isOwner())) {
    return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  }
  const { id } = await context.params;
  const job = await getJobAd(Number(id));
  if (!job) return NextResponse.json({ error: "Anzeige nicht gefunden." }, { status: 404 });
  return NextResponse.json({ job });
}

export async function PUT(request: Request, context: RouteContext) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 403 });
  }
  if (!(await isOwner())) {
    return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  }
  const { id } = await context.params;
  const numericId = Number(id);
  const body = (await request.json()) as Record<string, unknown>;
  if (body.contractType || body.city || body.mission) {
    const user = await getSessionUser();
    const input = readWizardInput(body);
    const invalid = validateWizard(input);
    if (invalid) return NextResponse.json({ error: invalid }, { status: 400 });
    if (!user) return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
    const saved = await saveJobAd(input, user, numericId);
    if ("error" in saved) return NextResponse.json({ error: saved.error }, { status: 400 });
    return NextResponse.json({ ok: true, id: saved.id });
  }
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
      numericId,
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
