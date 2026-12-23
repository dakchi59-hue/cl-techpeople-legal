import { NextResponse } from "next/server";
import { isOwner } from "@/lib/admin";
import { saveJobAd } from "@/lib/job-save";
import { readWizardInput, validateWizard } from "@/lib/job-wizard";
import { listJobAds } from "@/lib/jobs-db";
import { isSameOriginRequest } from "@/lib/origin";
import { getSessionUser } from "@/lib/session";

export async function GET() {
  return NextResponse.json({ items: await listJobAds({ includeInactive: await isOwner() }) });
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 403 });
  }
  if (!(await isOwner())) {
    return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  }
  const user = await getSessionUser();
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Ungültige Daten." }, { status: 400 });
  }
  const input = readWizardInput(body);
  const invalid = validateWizard(input);
  if (invalid) return NextResponse.json({ error: invalid }, { status: 400 });
  if (!user) return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  const saved = await saveJobAd(input, user);
  if ("error" in saved) return NextResponse.json({ error: saved.error }, { status: 400 });
  return NextResponse.json({ ok: true, id: saved.id });
}
