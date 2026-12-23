"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { WizardSteps } from "@/components/WizardSteps";

type ScreeningKind = "yes_no" | "text" | "choice";

type ChoiceOption = {
  label: string;
  pass: boolean;
};

type Question = {
  id?: number;
  question: string;
  kind: ScreeningKind;
  choices: string;
  options?: ChoiceOption[];
  active: boolean;
  required: boolean;
  fail_on_no: boolean;
};

const ANSWER_TYPES: { value: ScreeningKind; label: string }[] = [
  { value: "yes_no", label: "Ja / Nein" },
  { value: "text", label: "Freitext" },
  { value: "choice", label: "Auswahl / Kriterien" },
];

function screeningKind(value: unknown): ScreeningKind {
  return value === "text" || value === "choice" ? value : "yes_no";
}

function optionsFromChoices(choices: string): ChoiceOption[] {
  const raw = (choices ?? "").trim();
  if (!raw) return [{ label: "", pass: false }];
  if (raw.startsWith("[")) {
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed) && parsed.length) {
        return parsed.map((item) => {
          const row = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
          return {
            label: typeof row.label === "string" ? row.label : "",
            pass: row.pass === true,
          };
        });
      }
    } catch {
      return [{ label: "", pass: false }];
    }
  }
  const legacy = raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .map((label) => ({ label, pass: false }));
  return legacy.length ? legacy : [{ label: "", pass: false }];
}

function choiceOptions(question: Question): ChoiceOption[] {
  return Array.isArray(question.options) ? question.options : [];
}

function normalize(question: Question): Question {
  const kind = screeningKind(question.kind);
  const choices = question.choices ?? "";
  let options: ChoiceOption[] = [];
  if (kind === "choice") {
    options = Array.isArray(question.options) ? question.options : choices ? optionsFromChoices(choices) : [];
  }
  return {
    ...question,
    kind,
    choices,
    options,
    required: question.required !== false,
    active: question.active !== false,
    fail_on_no: kind === "yes_no" && question.fail_on_no === true,
  };
}

export function ScreeningPanel({ jobId }: { jobId: number }) {
  const router = useRouter();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function reload() {
    const response = await fetch(`/api/jobs/${jobId}/screening`);
    const data = (await response.json()) as { questions?: Question[]; confirmed?: boolean };
    setQuestions((data.questions ?? []).map(normalize));
    setConfirmed(Boolean(data.confirmed));
  }

  useEffect(() => {
    void reload();
  }, [jobId]);

  async function post(action: string) {
    setError(null);
    const response = await fetch(`/api/jobs/${jobId}/screening`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action,
        questions: questions.map((question) => ({
          ...question,
          choices:
            question.kind === "choice"
              ? JSON.stringify(
                  choiceOptions(question)
                    .map((option) => ({ label: option.label.trim(), pass: option.pass === true }))
                    .filter((option) => option.label),
                )
              : "",
        })),
      }),
    });
    const data = (await response.json()) as { error?: string; questions?: Question[]; confirmed?: boolean };
    if (!response.ok) {
      setError(data.error || "Aktion fehlgeschlagen.");
      return;
    }
    setQuestions((data.questions ?? []).map(normalize));
    setConfirmed(Boolean(data.confirmed));
    if (action === "confirm") router.push(`/verwaltung/stellenanzeige/${jobId}/meta`);
  }

  function update(index: number, patch: Partial<Question>) {
    const next = [...questions];
    const current = { ...questions[index], ...patch };
    if (patch.kind && patch.kind !== "yes_no") current.fail_on_no = false;
    if (!Array.isArray(current.options)) current.options = [];
    next[index] = current;
    setQuestions(next);
  }

  function updateOption(questionIndex: number, optionIndex: number, patch: Partial<ChoiceOption>) {
    const question = questions[questionIndex];
    const options = choiceOptions(question).map((option, index) => (index === optionIndex ? { ...option, ...patch } : option));
    update(questionIndex, { options });
  }

  return (
    <div>
      <WizardSteps current={4} jobId={jobId} screeningConfirmed={confirmed} />
      <p className="apply-form__hint">
        {confirmed ? "Screening ist bestätigt." : "Screening ist noch nicht bestätigt. Änderungen heben eine Bestätigung auf."}
      </p>
      <div className="apply-form">
        {questions.map((question, index) => (
          <div key={question.id ?? index} className="apply-form">
            <label>
              Frage {index + 1}
              <textarea
                rows={2}
                value={question.question}
                onChange={(e) => update(index, { question: e.target.value })}
              />
            </label>
            <label>
              Antworttyp
              <select
                value={question.kind}
                onChange={(e) => update(index, { kind: screeningKind(e.target.value) })}
              >
                {ANSWER_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </label>
            {question.kind === "choice" ? (
              <div className="screening-criteria">
                <h3>Kriterien / Antwortoptionen</h3>
                <p className="apply-form__hint">Nicht markierte Optionen = nicht bestanden (Knock-out).</p>
                {choiceOptions(question).map((option, optionIndex) => (
                  <div key={optionIndex} className="screening-criteria__row">
                    <input
                      value={option.label}
                      aria-label={`Kriterium ${optionIndex + 1}`}
                      onChange={(e) => updateOption(index, optionIndex, { label: e.target.value })}
                    />
                    <label className="apply-form__check">
                      <input
                        type="checkbox"
                        checked={option.pass}
                        onChange={(e) => updateOption(index, optionIndex, { pass: e.target.checked })}
                      />
                      <span>Erfüllt / bestanden</span>
                    </label>
                    <button
                      className="btn btn--ghost"
                      type="button"
                      onClick={() =>
                        update(index, {
                          options: choiceOptions(question).filter((_, current) => current !== optionIndex),
                        })
                      }
                    >
                      Entfernen
                    </button>
                  </div>
                ))}
                <button
                  className="btn btn--ghost"
                  type="button"
                  onClick={() => update(index, { options: [...choiceOptions(question), { label: "", pass: false }] })}
                >
                  Kriterium hinzufügen
                </button>
              </div>
            ) : null}
            <label className="apply-form__check">
              <input
                type="checkbox"
                checked={question.required}
                onChange={(e) => update(index, { required: e.target.checked })}
              />
              <span>Pflicht</span>
            </label>
            {question.kind !== "choice" ? (
              <label className="apply-form__check">
                <input
                  type="checkbox"
                  checked={question.kind === "yes_no" && question.fail_on_no}
                  disabled={question.kind !== "yes_no"}
                  onChange={(e) => update(index, { fail_on_no: e.target.checked })}
                />
                <span>Nein = nicht bestanden</span>
              </label>
            ) : null}
            <label className="apply-form__check">
              <input
                type="checkbox"
                checked={question.active}
                onChange={(e) => update(index, { active: e.target.checked })}
              />
              <span>Aktiv</span>
            </label>
          </div>
        ))}
        {error ? <p className="apply-form__error">{error}</p> : null}
        <div className="hero__actions">
          <button className="btn btn--ghost" type="button" onClick={() => void post("generate")}>Fragen neu erzeugen</button>
          <button className="btn btn--ghost" type="button" onClick={() => void post("save")}>Fragen speichern</button>
          <button className="btn" type="button" onClick={() => void post("confirm")}>Screening bestätigen</button>
        </div>
      </div>
    </div>
  );
}
