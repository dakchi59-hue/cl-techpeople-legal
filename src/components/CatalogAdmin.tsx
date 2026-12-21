"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export type CatalogAdminItem = {
  id: number;
  title: string;
  summary: string;
  body: string;
  place?: string;
  event_date?: string;
};

export function CatalogCreateForm({ kind }: { kind: "trainings" | "products" }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const endpoint = kind === "trainings" ? "/api/trainings" : "/api/products";
  const detailBase = kind === "trainings" ? "/verwaltung/schulungen" : "/verwaltung/produkte";

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(form.entries())),
    });
    const data = (await response.json()) as { error?: string; id?: number };
    if (!response.ok || !data.id) {
      setError(data.error || "Anlegen fehlgeschlagen.");
      return;
    }
    router.push(`${detailBase}/${data.id}`);
    router.refresh();
  }

  return (
    <form className="apply-form" onSubmit={onSubmit}>
      <label>Name<input name="title" required /></label>
      <label>Kurzbeschreibung<input name="summary" required={kind === "trainings"} /></label>
      {kind === "trainings" ? (
        <>
          <label>Ort<input name="place" /></label>
          <label>Datum<input name="eventDate" /></label>
        </>
      ) : null}
      <label>Beschreibung<textarea name="body" rows={5} /></label>
      {error ? <p className="apply-form__error">{error}</p> : null}
      <button className="btn" type="submit">
        {kind === "trainings" ? "Schulung anlegen" : "Produkt anlegen"}
      </button>
    </form>
  );
}

export function CatalogAdminList({
  kind,
  items,
}: {
  kind: "trainings" | "products";
  items: CatalogAdminItem[];
}) {
  const router = useRouter();
  const endpoint = kind === "trainings" ? "/api/trainings" : "/api/products";
  const detailBase = kind === "trainings" ? "/verwaltung/schulungen" : "/verwaltung/produkte";

  if (!items.length) {
    return <p>Noch keine Einträge vorhanden.</p>;
  }

  return (
    <div className="admin-list">
      {items.map((item) => (
        <article key={item.id} className="admin-list__row">
          <a href={`${detailBase}/${item.id}`}>
            <strong>{item.title}</strong>
            <span>{item.summary}</span>
            {kind === "trainings" ? (
              <span>
                {[item.place, item.event_date].filter(Boolean).join(" · ") || "Ort und Datum noch nicht angegeben"}
              </span>
            ) : null}
          </a>
          <button
            className="btn btn--ghost btn--small"
            type="button"
            onClick={async () => {
              const response = await fetch(`${endpoint}/${item.id}`, { method: "DELETE" });
              if (response.ok) router.refresh();
            }}
          >
            Löschen
          </button>
        </article>
      ))}
    </div>
  );
}

export function CatalogAdminEditor({
  kind,
  item,
}: {
  kind: "trainings" | "products";
  item: CatalogAdminItem;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const endpoint = kind === "trainings" ? "/api/trainings" : "/api/products";
  const listHref = kind === "trainings" ? "/verwaltung/schulungen" : "/verwaltung/produkte";

  async function onSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch(`${endpoint}/${item.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(form.entries())),
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      setError(data.error || "Speichern fehlgeschlagen.");
      return;
    }
    setNotice("Gespeichert.");
    router.refresh();
  }

  async function onDelete() {
    const response = await fetch(`${endpoint}/${item.id}`, { method: "DELETE" });
    if (!response.ok) {
      setError("Löschen fehlgeschlagen.");
      return;
    }
    router.push(listHref);
    router.refresh();
  }

  return (
    <form className="apply-form" onSubmit={onSave}>
      <label>Name<input name="title" defaultValue={item.title} required /></label>
      <label>Kurzbeschreibung<input name="summary" defaultValue={item.summary} required={kind === "trainings"} /></label>
      {kind === "trainings" ? (
        <>
          <label>Ort<input name="place" defaultValue={item.place ?? ""} /></label>
          <label>Datum<input name="eventDate" defaultValue={item.event_date ?? ""} /></label>
        </>
      ) : null}
      <label>Beschreibung<textarea name="body" rows={6} defaultValue={item.body} /></label>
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
