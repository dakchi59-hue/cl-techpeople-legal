import { NextResponse } from "next/server";
import { getJobAd } from "@/lib/jobs-db";
import { hasCurriculumVitae, loadProfile, profileReadyForApply } from "@/lib/profile";
import { choiceList, choicePasses, loadScreeningQuestions, screeningKind } from "@/lib/screening";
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
  if (user.role === "admin") {
    return NextResponse.json(
      { error: "Admins bewerben sich nicht über diese Schaltfläche." },
      { status: 403 },
    );
  }
  if (user.role !== "user") {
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
  const applyWith = body.applyWith === "profile" ? "profile" : body.applyWith === "cv" ? "cv" : "";
  const visitSource = body.visitSource === "social" ? "social" : "website";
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
  if (!applyWith) {
    return NextResponse.json(
      { error: "Bitte wählen Sie, ob Sie sich mit dem Lebenslauf oder mit dem Profil bewerben." },
      { status: 400 },
    );
  }

  const bundle = await loadProfile(user.id, user.email);
  const incomplete = profileReadyForApply(bundle.profile);
  if (incomplete) {
    return NextResponse.json({ error: incomplete }, { status: 400 });
  }
  if (!hasCurriculumVitae(bundle)) {
    return NextResponse.json(
      { error: "Bitte laden Sie zuerst einen Lebenslauf in Ihrem Profil hoch." },
      { status: 400 },
    );
  }

  const questions = (await loadScreeningQuestions(job.id)).filter((question) => question.active);
  const submitted = Array.isArray(body.screeningAnswers) ? body.screeningAnswers : [];
  const answerById = new Map<number, string>();
  for (const item of submitted) {
    const row = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
    const questionId = Number(row.questionId);
    if (!Number.isInteger(questionId)) continue;
    answerById.set(questionId, clean(row.answer, 1000));
  }
  const storedAnswers: { questionId: number; question: string; answer: string; required: boolean }[] = [];
  for (const question of questions) {
    const answer = answerById.get(question.id) ?? "";
    const required = question.required !== false;
    const kind = screeningKind(question.kind);
    if (required && !answer) {
      return NextResponse.json(
        { error: "Bitte beantworten Sie alle Pflichtfragen." },
        { status: 400 },
      );
    }
    if (answer && kind === "yes_no" && answer !== "Ja" && answer !== "Nein") {
      return NextResponse.json({ error: "Bitte beantworten Sie die Screening-Fragen gültig." }, { status: 400 });
    }
    if (answer && kind === "choice" && !choiceList(question.choices).includes(answer)) {
      return NextResponse.json({ error: "Bitte beantworten Sie die Screening-Fragen gültig." }, { status: 400 });
    }
    if (kind === "choice" && answer && !choicePasses(question.choices, answer)) {
      return NextResponse.json(
        { error: "Das Screening wurde nicht bestanden. Die Bewerbung wurde nicht gespeichert." },
        { status: 400 },
      );
    }
    if (kind === "yes_no" && question.fail_on_no === true && answer === "Nein") {
      return NextResponse.json(
        { error: "Das Screening wurde nicht bestanden. Die Bewerbung wurde nicht gespeichert." },
        { status: 400 },
      );
    }
    storedAnswers.push({
      questionId: question.id,
      question: question.question,
      answer,
      required,
    });
  }

  const rows = await sql<{ id: string }>(
    `insert into applications (
      user_id, first_name, last_name, email, phone, position_id, position_title,
      cover_letter, available_from, privacy_accepted, apply_source, visit_source
    ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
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
      applyWith,
      visitSource,
    ],
  );

  const applicationId = rows[0]?.id;
  if (applicationId) {
    for (const item of storedAnswers) {
      await sql(
        `insert into application_screening_answers (application_id, question_id, question, answer, required)
         values ($1,$2,$3,$4,$5)`,
        [applicationId, item.questionId, item.question, item.answer, item.required],
      );
    }
  }

  return NextResponse.json({
    ok: true,
    id: applicationId,
    message: "Ihre Bewerbung wurde erfolgreich übermittelt.",
  });
}
