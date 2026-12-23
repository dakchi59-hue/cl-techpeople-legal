"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { JobAd } from "@/lib/jobs-db";

export function JobAdminPanel({ job }: { job: JobAd }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function onSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch(`/api/jobs/${job.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(form.entries())),
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      setError(data.error || "Speichern fehlgeschlagen.");
      return;
    }
    setNotice("Stellenanzeige gespeichert.");
    router.refresh();
  }

  async function onDelete() {
    const response = await fetch(`/api/jobs/${job.id}`, { method: "DELETE" });
    if (!response.ok) {
      setError("Löschen fehlgeschlagen.");
      return;
    }
    router.push("/karriere");
    router.refresh();
  }

  return (
    <form className="apply-form" onSubmit={onSave}>
      <h2>Stellenanzeige bearbeiten</h2>
      <p>
        <Link href={`/verwaltung/stellenanzeige/${job.id}`}>Im Assistenten bearbeiten</Link>
      </p>
      <p>
        <Link className="btn" href={`/verwaltung/stellenanzeige/${job.id}/social`}>
          In sozialen Medien veröffentlichen
        </Link>
      </p>
      <label>Titel<input name="title" defaultValue={job.title} required /></label>
      <label>Ort<input name="location" defaultValue={job.location} /></label>
      <label>Art<input name="employmentType" defaultValue={job.employment_type} /></label>
      <label>Schwerpunkt<input name="focus" defaultValue={job.focus} /></label>
      <label>Kurztext<input name="summary" defaultValue={job.summary} /></label>
      <label>Beschreibung<textarea name="description" rows={6} defaultValue={job.description} /></label>
      {error ? <p className="apply-form__error">{error}</p> : null}
      {notice ? <p className="apply-form__success">{notice}</p> : null}
      <div className="hero__actions">
        <button className="btn" type="submit">Speichern</button>
        <button className="btn btn--ghost" type="button" onClick={() => void onDelete()}>
          Löschen
        </button>
      </div>
    </form>
  );
}
