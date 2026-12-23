"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { WizardSteps } from "@/components/WizardSteps";

type Question = {
  id?: number;
  question: string;
  kind: string;
  choices: string;
  active: boolean;
  required: boolean;
  fail_on_no: boolean;
};

function normalize(question: Question): Question {
  return {
    ...question,
    required: question.required !== false,
    active: question.active !== false,
    fail_on_no: question.fail_on_no === true,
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
      body: JSON.stringify({ action, questions }),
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
    next[index] = { ...questions[index], ...patch };
    setQuestions(next);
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
            <label className="apply-form__check">
              <input
                type="checkbox"
                checked={question.required}
                onChange={(e) => update(index, { required: e.target.checked })}
              />
              <span>Pflicht</span>
            </label>
            <label className="apply-form__check">
              <input
                type="checkbox"
                checked={question.fail_on_no}
                onChange={(e) => update(index, { fail_on_no: e.target.checked })}
              />
              <span>Nein = nicht bestanden</span>
            </label>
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
