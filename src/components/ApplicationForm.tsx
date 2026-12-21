"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { jobs } from "@/lib/jobs";

type FormState = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  positionId: string;
  linkedinUrl: string;
  portfolioUrl: string;
  coverLetter: string;
  experienceYears: string;
  availableFrom: string;
  privacyAccepted: boolean;
};

const empty: FormState = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  positionId: "",
  linkedinUrl: "",
  portfolioUrl: "",
  coverLetter: "",
  experienceYears: "",
  availableFrom: "",
  privacyAccepted: false,
};

function resolvePosition(id: string | null): string {
  return jobs.find((job) => job.id === id)?.id ?? jobs[0]?.id ?? "";
}

export function ApplicationForm() {
  const searchParams = useSearchParams();
  const stelle = searchParams.get("stelle");
  const defaultPosition = resolvePosition(stelle);
  const [form, setForm] = useState<FormState>({
    ...empty,
    positionId: defaultPosition,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successId, setSuccessId] = useState<string | null>(null);

  useEffect(() => {
    setForm((current) => ({
      ...current,
      positionId: resolvePosition(stelle),
    }));
  }, [stelle]);

  const selectedJob = useMemo(
    () => jobs.find((job) => job.id === form.positionId),
    [form.positionId],
  );

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await response.json()) as {
        error?: string;
        id?: string;
        message?: string;
      };
      if (!response.ok) {
        setError(data.error || "Die Bewerbung konnte nicht gesendet werden.");
        return;
      }
      const rawId = String(data.id ?? "ok");
      const ref =
        /^\d+$/.test(rawId) ? `CL-${rawId.padStart(4, "0")}` : rawId;
      setSuccessId(ref);
      setForm({ ...empty, positionId: defaultPosition });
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
          Vielen Dank. Wir haben Ihre Unterlagen gespeichert und melden uns
          zeitnah bei Ihnen.
        </p>
        <p className="apply-success__ref">Referenz: {successId}</p>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => setSuccessId(null)}
        >
          Weitere Bewerbung senden
        </button>
      </div>
    );
  }

  return (
    <form className="apply-form" onSubmit={onSubmit} noValidate>
      <div className="apply-form__grid">
        <label>
          Vorname *
          <input
            name="firstName"
            autoComplete="given-name"
            required
            value={form.firstName}
            onChange={(e) => update("firstName", e.target.value)}
          />
        </label>
        <label>
          Nachname *
          <input
            name="lastName"
            autoComplete="family-name"
            required
            value={form.lastName}
            onChange={(e) => update("lastName", e.target.value)}
          />
        </label>
        <label>
          E-Mail *
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
          />
        </label>
        <label>
          Telefon
          <input
            type="tel"
            name="phone"
            autoComplete="tel"
            value={form.phone}
            onChange={(e) => update("phone", e.target.value)}
          />
        </label>
      </div>

      <label>
        Position *
        <select
          name="positionId"
          required
          value={form.positionId}
          onChange={(e) => update("positionId", e.target.value)}
        >
          {jobs.map((job) => (
            <option key={job.id} value={job.id}>
              {job.title}
            </option>
          ))}
        </select>
      </label>
      {selectedJob ? (
        <p className="apply-form__hint">
          {selectedJob.focus} · {selectedJob.location} · {selectedJob.type}
        </p>
      ) : null}

      <div className="apply-form__grid">
        <label>
          Berufserfahrung
          <input
            name="experienceYears"
            placeholder="z. B. 5 Jahre"
            value={form.experienceYears}
            onChange={(e) => update("experienceYears", e.target.value)}
          />
        </label>
        <label>
          Verfügbar ab
          <input
            name="availableFrom"
            placeholder="z. B. sofort / 01.04.2026"
            value={form.availableFrom}
            onChange={(e) => update("availableFrom", e.target.value)}
          />
        </label>
        <label>
          LinkedIn / Profil-URL
          <input
            type="url"
            name="linkedinUrl"
            placeholder="https://"
            value={form.linkedinUrl}
            onChange={(e) => update("linkedinUrl", e.target.value)}
          />
        </label>
        <label>
          Portfolio / GitHub
          <input
            type="url"
            name="portfolioUrl"
            placeholder="https://"
            value={form.portfolioUrl}
            onChange={(e) => update("portfolioUrl", e.target.value)}
          />
        </label>
      </div>

      <label>
        Motivationsschreiben *
        <textarea
          name="coverLetter"
          required
          rows={7}
          minLength={40}
          placeholder="Erzählen Sie uns, warum Sie zu CL Technology GmbH passen und was Sie mitbringen."
          value={form.coverLetter}
          onChange={(e) => update("coverLetter", e.target.value)}
        />
      </label>

      <label className="apply-form__check">
        <input
          type="checkbox"
          checked={form.privacyAccepted}
          onChange={(e) => update("privacyAccepted", e.target.checked)}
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

      {error ? (
        <p className="apply-form__error" role="alert">
          {error}
        </p>
      ) : null}

      <button type="submit" className="btn" disabled={submitting}>
        {submitting ? "Wird gesendet…" : "Bewerbung absenden"}
      </button>
    </form>
  );
}
