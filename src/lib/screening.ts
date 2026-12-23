import { sql } from "@/lib/db";

export type ScreeningKind = "yes_no" | "text" | "choice";

export type ScreeningChoiceOption = {
  label: string;
  pass: boolean;
};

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

export function parseChoiceOptions(choices: string): ScreeningChoiceOption[] {
  const raw = choices.trim();
  if (!raw) return [];
  if (raw.startsWith("[")) {
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) return [];
      return parsed
        .map((item) => {
          const row = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
          const label = typeof row.label === "string" ? row.label.trim().slice(0, 200) : "";
          return { label, pass: row.pass === true };
        })
        .filter((item) => item.label);
    } catch {
      return [];
    }
  }
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .map((label) => ({ label, pass: false }));
}

export function serializeChoiceOptions(options: ScreeningChoiceOption[]): string {
  return JSON.stringify(
    options
      .map((item) => ({ label: item.label.trim().slice(0, 200), pass: item.pass === true }))
      .filter((item) => item.label),
  );
}

export function choiceList(choices: string): string[] {
  return parseChoiceOptions(choices).map((item) => item.label);
}

export function choicePasses(choices: string, answer: string): boolean {
  return parseChoiceOptions(choices).some((item) => item.label === answer && item.pass);
}
