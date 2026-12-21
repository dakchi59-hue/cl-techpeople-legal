"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";

export type ApplyJob = {
  id: number;
  title: string;
  location: string;
  employment_type: string;
  focus: string;
};

export function ApplicationForm({
  jobs,
  profileSummary,
}: {
  jobs: ApplyJob[];
  profileSummary: string;
}) {
  const searchParams = useSearchParams();
  const stelle = searchParams.get("stelle");
  const initial = jobs.find((job) => String(job.id) === stelle)?.id ?? jobs[0]?.id ?? 0;
  const [positionId, setPositionId] = useState(String(initial || ""));
  const [coverLetter, setCoverLetter] = useState("");
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successId, setSuccessId] = useState<string | null>(null);

  const selectedJob = useMemo(
    () => jobs.find((job) => String(job.id) === positionId),
    [jobs, positionId],
  );

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ positionId, coverLetter, privacyAccepted }),
      });
      const data = (await response.json()) as { error?: string; id?: string };
      if (!response.ok) {
        setError(data.error || "Die Bewerbung konnte nicht gesendet werden.");
        return;
      }
      const rawId = String(data.id ?? "ok");
      setSuccessId(/^\d+$/.test(rawId) ? `CL-${rawId.padStart(4, "0")}` : rawId);
    } catch {
      setError("Netzwerkfehler. Bitte versuchen Sie es erneut.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!jobs.length) {
    return <p>Derzeit sind keine Stellenanzeigen veröffentlicht.</p>;
  }

  if (successId) {
    return (
      <div className="apply-success" role="status">
        <h3>Bewerbung eingegangen</h3>
        <p>Vielen Dank. Wir haben Ihre Bewerbung mit Ihrem Profil gespeichert.</p>
        <p className="apply-success__ref">Referenz: {successId}</p>
      </div>
    );
  }

  return (
    <form className="apply-form" onSubmit={onSubmit}>
      <p className="apply-form__hint">{profileSummary}</p>
      <label>
        Position *
        <select value={positionId} onChange={(e) => setPositionId(e.target.value)} required>
          {jobs.map((job) => (
            <option key={job.id} value={job.id}>
              {job.title}
            </option>
          ))}
        </select>
      </label>
      {selectedJob ? (
        <p className="apply-form__hint">
          {[selectedJob.focus, selectedJob.location, selectedJob.employment_type].filter(Boolean).join(" · ")}
        </p>
      ) : null}
      <label>
        Motivationsschreiben *
        <textarea
          required
          rows={7}
          minLength={40}
          value={coverLetter}
          onChange={(e) => setCoverLetter(e.target.value)}
        />
      </label>
      <label className="apply-form__check">
        <input
          type="checkbox"
          checked={privacyAccepted}
          onChange={(e) => setPrivacyAccepted(e.target.checked)}
          required
        />
        <span>
          Ich habe die{" "}
          <Link href="/datenschutz" target="_blank">
            Datenschutzerklärung
          </Link>{" "}
          gelesen und willige in die Verarbeitung meiner Bewerbungsdaten ein. *
        </span>
      </label>
      {error ? <p className="apply-form__error">{error}</p> : null}
      <button type="submit" className="btn" disabled={submitting}>
        {submitting ? "Wird gesendet…" : "Bewerbung absenden"}
      </button>
    </form>
  );
}
