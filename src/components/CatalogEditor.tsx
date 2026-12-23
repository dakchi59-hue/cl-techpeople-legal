"use client";

import { FormEvent, useRef, useState } from "react";

export type CatalogItem = {
  id: number;
  slug: string;
  title: string;
  summary: string;
  body: string;
};

type CatalogEditorProps = {
  kind: "trainings" | "products";
  items: CatalogItem[];
};

export function CatalogEditor({ kind, items }: CatalogEditorProps) {
  const [list, setList] = useState(items);
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const creatingRef = useRef(false);
  const endpoint = kind === "trainings" ? "/api/trainings" : "/api/products";
  const noun = kind === "trainings" ? "Schulung" : "Produkt";

  async function refresh() {
    const response = await fetch(endpoint);
    const data = (await response.json()) as { items: CatalogItem[] };
    setList(data.items);
  }

  async function onCreate(event: FormEvent) {
    event.preventDefault();
    if (creatingRef.current) return;
    creatingRef.current = true;
    setCreating(true);
    setError(null);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, summary, body }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error || "Anlegen fehlgeschlagen.");
        return;
      }
      setTitle("");
      setSummary("");
      setBody("");
      await refresh();
    } finally {
      creatingRef.current = false;
      setCreating(false);
    }
  }

  async function onSave(item: CatalogItem) {
    setError(null);
    const response = await fetch(`${endpoint}/${item.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(item),
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      setError(data.error || "Speichern fehlgeschlagen.");
      return;
    }
    await refresh();
  }

  async function onDelete(id: number) {
    setError(null);
    const response = await fetch(`${endpoint}/${id}`, { method: "DELETE" });
    if (!response.ok) {
      setError("Löschen fehlgeschlagen.");
      return;
    }
    await refresh();
  }

  return (
    <div className="catalog-editor">
      <form className="apply-form" onSubmit={onCreate}>
        <h3>Neue {noun} anlegen</h3>
        <label>
          Titel
          <input value={title} onChange={(e) => setTitle(e.target.value)} required />
        </label>
        <label>
          Kurztext
          <input value={summary} onChange={(e) => setSummary(e.target.value)} />
        </label>
        <label>
          Beschreibung
          <textarea value={body} rows={4} onChange={(e) => setBody(e.target.value)} />
        </label>
        <button type="submit" className="btn" disabled={creating}>
          {creating ? "Wird angelegt…" : `${noun} hinzufügen`}
        </button>
      </form>

      {error ? <p className="apply-form__error">{error}</p> : null}

      <div className="catalog-editor__list">
        {list.map((item) => (
          <article key={item.id} className="apply-shell">
            <label>
              Titel
              <input
                value={item.title}
                onChange={(e) =>
                  setList((current) =>
                    current.map((row) =>
                      row.id === item.id ? { ...row, title: e.target.value } : row,
                    ),
                  )
                }
              />
            </label>
            <label>
              Kurztext
              <input
                value={item.summary}
                onChange={(e) =>
                  setList((current) =>
                    current.map((row) =>
                      row.id === item.id ? { ...row, summary: e.target.value } : row,
                    ),
                  )
                }
              />
            </label>
            <label>
              Beschreibung
              <textarea
                rows={4}
                value={item.body}
                onChange={(e) =>
                  setList((current) =>
                    current.map((row) =>
                      row.id === item.id ? { ...row, body: e.target.value } : row,
                    ),
                  )
                }
              />
            </label>
            <div className="hero__actions">
              <button type="button" className="btn" onClick={() => onSave(item)}>
                Speichern
              </button>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => onDelete(item.id)}
              >
                Löschen
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
