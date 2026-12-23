"use client";

import { FormEvent, useState } from "react";

export type JobAdItem = {
  id: number;
  title: string;
  location: string;
  employment_type: string;
  focus: string;
  summary: string;
  description: string;
};

export function JobEditor({ items }: { items: JobAdItem[] }) {
  const [list, setList] = useState(items);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    const response = await fetch("/api/jobs");
    const data = (await response.json()) as { items: JobAdItem[] };
    setList(data.items);
  }

  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const response = await fetch("/api/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(form.entries())),
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      setError(data.error || "Anlegen fehlgeschlagen.");
      return;
    }
    formElement.reset();
    await refresh();
  }

  return (
    <div className="catalog-editor">
      <form className="apply-form" onSubmit={onCreate}>
        <h3>Neue Stellenanzeige</h3>
        <label>Titel<input name="title" required /></label>
        <label>Ort<input name="location" /></label>
        <label>Art<input name="employmentType" /></label>
        <label>Schwerpunkt<input name="focus" /></label>
        <label>Kurztext<input name="summary" /></label>
        <label>Beschreibung<textarea name="description" rows={4} /></label>
        <button className="btn" type="submit">Stellenanzeige anlegen</button>
      </form>
      {error ? <p className="apply-form__error">{error}</p> : null}
      {list.map((item) => (
        <article key={item.id} className="apply-shell">
          <label>Titel<input value={item.title} onChange={(e) => setList(list.map((row) => row.id === item.id ? { ...row, title: e.target.value } : row))} /></label>
          <label>Ort<input value={item.location} onChange={(e) => setList(list.map((row) => row.id === item.id ? { ...row, location: e.target.value } : row))} /></label>
          <label>Art<input value={item.employment_type} onChange={(e) => setList(list.map((row) => row.id === item.id ? { ...row, employment_type: e.target.value } : row))} /></label>
          <label>Kurztext<input value={item.summary} onChange={(e) => setList(list.map((row) => row.id === item.id ? { ...row, summary: e.target.value } : row))} /></label>
          <label>Beschreibung<textarea value={item.description} onChange={(e) => setList(list.map((row) => row.id === item.id ? { ...row, description: e.target.value } : row))} /></label>
          <div className="hero__actions">
            <button
              type="button"
              className="btn"
              onClick={async () => {
                await fetch(`/api/jobs/${item.id}`, {
                  method: "PUT",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    title: item.title,
                    location: item.location,
                    employmentType: item.employment_type,
                    focus: item.focus,
                    summary: item.summary,
                    description: item.description,
                  }),
                });
                await refresh();
              }}
            >
              Speichern
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={async () => {
                await fetch(`/api/jobs/${item.id}`, { method: "DELETE" });
                await refresh();
              }}
            >
              Löschen
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
