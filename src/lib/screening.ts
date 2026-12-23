import { sql } from "@/lib/db";

export type ScreeningKind = "yes_no" | "text" | "choice";

export type ScreeningQuestionRow = {
  id: number;
  question: string;
  kind: string;
  choices: string;
  active: boolean;
  required: boolean;
  fail_on_no: boolean;
};

export function screeningKind(value: unknown): ScreeningKind {
  return value === "text" || value === "choice" ? value : "yes_no";
}

export async function loadScreeningQuestions(jobId: number): Promise<ScreeningQuestionRow[]> {
  return sql<ScreeningQuestionRow>(
    `select id, question, kind, choices, active, required, fail_on_no
     from job_screening_questions
     where job_id = $1
     order by sort_order, id`,
    [jobId],
  );
}

export function choiceList(choices: string): string[] {
  return choices
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}
