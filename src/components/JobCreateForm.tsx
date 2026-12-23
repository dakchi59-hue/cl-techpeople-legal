"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export function JobCreateForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(form.entries())),
    });
    const data = (await response.json()) as { error?: string; id?: number };
    if (!response.ok || !data.id) {
      setError(data.error || "Anlegen fehlgeschlagen.");
      return;
    }
    router.push(`/karriere/${data.id}`);
    router.refresh();
  }

  return (
    <form className="apply-form" onSubmit={onSubmit}>
      <label>Titel<input name="title" required /></label>
      <label>Ort<input name="location" /></label>
      <label>Art<input name="employmentType" /></label>
      <label>Schwerpunkt<input name="focus" /></label>
      <label>Kurztext<input name="summary" /></label>
      <label>Beschreibung<textarea name="description" rows={6} /></label>
      {error ? <p className="apply-form__error">{error}</p> : null}
      <button className="btn" type="submit">Stellenanzeige anlegen</button>
    </form>
  );
}
