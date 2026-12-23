import { NextResponse } from "next/server";
import { isOwner } from "@/lib/admin";
import { generateScreeningQuestions } from "@/lib/job-ai";
import { clean } from "@/lib/job-wizard";
import { getJobAd } from "@/lib/jobs-db";
import { screeningConfirmed } from "@/lib/job-social";
import {
  choiceList,
  loadScreeningQuestions,
  parseChoiceOptions,
  screeningKind,
  serializeChoiceOptions,
  type ScreeningChoiceOption,
} from "@/lib/screening";
import { sql } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/origin";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  if (!(await isOwner())) return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  const jobId = Number((await context.params).id);
  if (!(await getJobAd(jobId))) return NextResponse.json({ error: "Anzeige nicht gefunden." }, { status: 404 });
  return NextResponse.json({
    questions: await loadScreeningQuestions(jobId),
    confirmed: await screeningConfirmed(jobId),
  });
}

export async function POST(request: Request, context: RouteContext) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 403 });
  }
  if (!(await isOwner())) return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  const jobId = Number((await context.params).id);
  const job = await getJobAd(jobId);
  if (!job) return NextResponse.json({ error: "Anzeige nicht gefunden." }, { status: 404 });
  const body = (await request.json()) as Record<string, unknown>;
  const action = clean(body.action, 40);

  if (action === "generate") {
    const questions = await generateScreeningQuestions({
      title: job.title,
      city: job.city,
      description: job.description,
      mission: job.mission,
      profile: job.profile,
    });
    await sql("delete from job_screening_questions where job_id = $1", [jobId]);
    for (const [index, question] of questions.entries()) {
      await sql(
        `insert into job_screening_questions (job_id, question, kind, choices, active, required, fail_on_no, sort_order)
         values ($1,$2,$3,$4,true,true,false,$5)`,
        [jobId, question.question, question.kind, question.choices, index + 1],
      );
    }
    await sql(
      `insert into job_screening_meta (job_id, confirmed_at) values ($1, null)
       on conflict (job_id) do update set confirmed_at = null`,
      [jobId],
    );
  }

  if (action === "save") {
    const questions = Array.isArray(body.questions) ? body.questions : [];
    const prepared: {
      question: string;
      kind: ReturnType<typeof screeningKind>;
      choices: string;
      active: boolean;
      required: boolean;
      fail_on_no: boolean;
    }[] = [];
    for (const item of questions) {
      const row = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
      const question = clean(row.question, 400);
      if (!question) continue;
      const kind = screeningKind(row.kind);
      let choices = "";
      if (kind === "choice") {
        const options = Array.isArray(row.options)
          ? row.options
              .map((item) => {
                const option = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
                return {
                  label: clean(option.label, 200),
                  pass: option.pass === true,
                } satisfies ScreeningChoiceOption;
              })
              .filter((item) => item.label)
          : parseChoiceOptions(clean(row.choices, 4000));
        choices = serializeChoiceOptions(options);
        if (choiceList(choices).length < 1) {
          return NextResponse.json(
            { error: "Bitte geben Sie mindestens ein Kriterium für Auswahl / Kriterien an." },
            { status: 400 },
          );
        }
      }
      prepared.push({
        question,
        kind,
        choices,
        active: row.active !== false,
        required: row.required !== false,
        fail_on_no: kind === "yes_no" && row.fail_on_no === true,
      });
    }
    await sql("delete from job_screening_questions where job_id = $1", [jobId]);
    for (const [index, row] of prepared.entries()) {
      await sql(
        `insert into job_screening_questions (job_id, question, kind, choices, active, required, fail_on_no, sort_order)
         values ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [jobId, row.question, row.kind, row.choices, row.active, row.required, row.fail_on_no, index + 1],
      );
    }
    await sql(
      `insert into job_screening_meta (job_id, confirmed_at) values ($1, null)
       on conflict (job_id) do update set confirmed_at = null`,
      [jobId],
    );
  }

  if (action === "confirm") {
    const active = await sql<{ n: number }>(
      "select count(*)::int as n from job_screening_questions where job_id = $1 and active = true",
      [jobId],
    );
    if ((active[0]?.n ?? 0) < 1) {
      return NextResponse.json({ error: "Mindestens eine aktive Frage ist erforderlich." }, { status: 400 });
    }
    await sql(
      `insert into job_screening_meta (job_id, confirmed_at) values ($1, now())
       on conflict (job_id) do update set confirmed_at = now()`,
      [jobId],
    );
  }

  return NextResponse.json({
    questions: await loadScreeningQuestions(jobId),
    confirmed: await screeningConfirmed(jobId),
  });
}
