"use client";

import { FormEvent, useState } from "react";

export function VerwaltungGate({ secretConfigured }: { secretConfigured: boolean }) {
  const [secret, setSecret] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const response = await fetch("/api/admin/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret }),
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      setError(data.error || "Zugang nicht möglich.");
      return;
    }
    window.location.reload();
  }

  return (
    <section className="section">
      <header className="page-hero" style={{ marginTop: 0 }}>
        <p className="section__eyebrow">Inhaberbereich</p>
        <h1>Verwaltung</h1>
        <p>
          Dieser Bereich ist nur für die Administration. Die öffentliche Website
          bleibt ohne Passwort erreichbar.
        </p>
      </header>
      {secretConfigured ? (
        <form className="apply-form apply-shell" onSubmit={onSubmit}>
          <label>
            ADMIN_SECRET
            <input
              type="password"
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              autoComplete="off"
              required
            />
          </label>
          {error ? <p className="apply-form__error">{error}</p> : null}
          <button type="submit" className="btn">
            Verwaltung öffnen
          </button>
        </form>
      ) : (
        <p className="apply-form__error">
          ADMIN_SECRET ist nicht gesetzt. Die Bearbeitung bleibt gesperrt.
        </p>
      )}
    </section>
  );
}
