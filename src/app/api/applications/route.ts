import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { getJob } from "@/lib/jobs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_TEXT = 4000;

function isSameOriginRequest(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site === "same-origin" || site === "none") return true;
  if (site) return false;
  const origin = request.headers.get("origin");
  if (!origin || origin === "null") return false;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

function clean(value: unknown, max = 200): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Ungültige Daten." }, { status: 400 });
  }

  const firstName = clean(body.firstName, 80);
  const lastName = clean(body.lastName, 80);
  const email = clean(body.email, 160).toLowerCase();
  const phone = clean(body.phone, 40);
  const positionId = clean(body.positionId, 80);
  const linkedinUrl = clean(body.linkedinUrl, 300);
  const portfolioUrl = clean(body.portfolioUrl, 300);
  const coverLetter = clean(body.coverLetter, MAX_TEXT);
  const experienceYears = clean(body.experienceYears, 40);
  const availableFrom = clean(body.availableFrom, 80);
  const privacyAccepted = body.privacyAccepted === true;

  const job = getJob(positionId);
  if (!job) {
    return NextResponse.json(
      { error: "Bitte wählen Sie eine offene Position." },
      { status: 400 },
    );
  }
  if (!firstName || !lastName) {
    return NextResponse.json(
      { error: "Bitte geben Sie Vor- und Nachnamen an." },
      { status: 400 },
    );
  }
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json(
      { error: "Bitte geben Sie eine gültige E-Mail-Adresse an." },
      { status: 400 },
    );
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

  const rows = await sql<{ id: string }>(
    `insert into applications (
      first_name, last_name, email, phone, position_id, position_title,
      linkedin_url, portfolio_url, cover_letter, experience_years,
      available_from, privacy_accepted
    ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
    returning id`,
    [
      firstName,
      lastName,
      email,
      phone || null,
      job.id,
      job.title,
      linkedinUrl || null,
      portfolioUrl || null,
      coverLetter,
      experienceYears || null,
      availableFrom || null,
      privacyAccepted,
    ],
  );

  return NextResponse.json({
    ok: true,
    id: rows[0]?.id,
    message: "Ihre Bewerbung wurde erfolgreich übermittelt.",
  });
}
