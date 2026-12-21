import { NextResponse } from "next/server";
import { getJobAd } from "@/lib/jobs-db";
import { hasCurriculumVitae, loadProfile } from "@/lib/profile";
import { getSessionUser } from "@/lib/session";
import { sql } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/origin";

function clean(value: unknown, max = 200): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 403 });
  }

  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Bitte melden Sie sich an, um sich zu bewerben." }, { status: 401 });
  }
  if (!user.confirmed) {
    return NextResponse.json(
      { error: "Bitte bestätigen Sie zuerst Ihre E-Mail-Adresse." },
      { status: 403 },
    );
  }
  if (user.role !== "user" && user.role !== "admin") {
    return NextResponse.json({ error: "Nicht berechtigt." }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Ungültige Daten." }, { status: 400 });
  }

  const jobId = Number(body.positionId);
  const coverLetter = clean(body.coverLetter, 4000);
  const privacyAccepted = body.privacyAccepted === true;
  const job = Number.isInteger(jobId) ? await getJobAd(jobId) : undefined;
  if (!job) {
    return NextResponse.json({ error: "Bitte wählen Sie eine offene Position." }, { status: 400 });
  }
  if (coverLetter.length < 40) {
    return NextResponse.json(
      { error: "Bitte beschreiben Sie Ihre Motivation etwas ausführlicher." },
      { status: 400 },
    );
  }
  if (!privacyAccepted) {
    return NextResponse.json(
      { error: "Bitte stimmen Sie der Datenschutzerklärung zu." },
      { status: 400 },
    );
  }

  const bundle = await loadProfile(user.id, user.email);
  if (!hasCurriculumVitae(bundle)) {
    return NextResponse.json(
      { error: "Bitte laden Sie zuerst einen Lebenslauf in Ihrem Profil hoch." },
      { status: 400 },
    );
  }

  const rows = await sql<{ id: string }>(
    `insert into applications (
      user_id, first_name, last_name, email, phone, position_id, position_title,
      cover_letter, available_from, privacy_accepted
    ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
    returning id`,
    [
      user.id,
      bundle.profile.firstName,
      bundle.profile.lastName,
      user.email,
      bundle.profile.phone,
      String(job.id),
      job.title,
      coverLetter,
      bundle.profile.availableFrom,
      privacyAccepted,
    ],
  );

  return NextResponse.json({
    ok: true,
    id: rows[0]?.id,
    message: "Ihre Bewerbung wurde erfolgreich übermittelt.",
  });
}
