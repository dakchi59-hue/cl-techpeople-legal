"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

export type ApplyJob = {
  id: number;
  title: string;
  location: string;
  employment_type: string;
  focus: string;
};

export function ApplicationForm({
  job,
  profileName,
  cvTitle,
  cvFilename,
}: {
  job: ApplyJob;
  profileName: string;
  cvTitle: string;
  cvFilename: string;
}) {
  const [applyWith, setApplyWith] = useState<"cv" | "profile">("cv");
  const [coverLetter, setCoverLetter] = useState("");
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successId, setSuccessId] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          positionId: job.id,
          coverLetter,
          privacyAccepted,
          applyWith,
        }),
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

  if (successId) {
    return (
      <div className="apply-success" role="status">
        <h3>Bewerbung eingegangen</h3>
        <p>
          Vielen Dank. Wir haben Ihre Bewerbung mit{" "}
          {applyWith === "cv" ? "Ihrem hochgeladenen Lebenslauf" : "Ihrem CL Technology Profil"} gespeichert.
        </p>
        <p className="apply-success__ref">Referenz: {successId}</p>
      </div>
    );
  }

  return (
    <form className="apply-form" onSubmit={onSubmit}>
      <p className="apply-form__hint">
        {[job.focus, job.location, job.employment_type].filter(Boolean).join(" · ")}
      </p>
      <fieldset className="apply-form">
        <legend>Bewerbungsunterlage</legend>
        <p className="apply-form__hint">
          Bewerben Sie sich mit einem Anschreiben und entweder mit Ihrem hochgeladenen Lebenslauf oder mit Ihrem CL Technology Profil.
        </p>
        <label className="apply-form__check">
          <input
            type="radio"
            name="applyWith"
            value="cv"
            checked={applyWith === "cv"}
            onChange={() => setApplyWith("cv")}
          />
          <span>
            Hochgeladener Lebenslauf: {cvTitle}
            {cvFilename ? ` (${cvFilename})` : ""}
          </span>
        </label>
        <label className="apply-form__check">
          <input
            type="radio"
            name="applyWith"
            value="profile"
            checked={applyWith === "profile"}
            onChange={() => setApplyWith("profile")}
          />
          <span>CL Technology Profil: {profileName}</span>
        </label>
      </fieldset>
      <label>
        Anschreiben *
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
