"use client";

import { FormEvent, useState } from "react";

export function CreateAdminForm() {
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmUrl, setConfirmUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const response = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: form.get("email"),
        password: form.get("password"),
      }),
    });
    const data = (await response.json()) as { error?: string; notice?: string; confirmUrl?: string };
    if (!response.ok) {
      setError(data.error || "Admin konnte nicht angelegt werden.");
      return;
    }
    setNotice(data.notice || "Admin angelegt.");
    setConfirmUrl(data.confirmUrl ?? null);
    formElement.reset();
  }

  return (
    <form className="apply-form" onSubmit={onSubmit}>
      <h3>Weiteren Admin anlegen</h3>
      <label>E-Mail<input type="email" name="email" required /></label>
      <label>Passwort<input type="password" name="password" minLength={8} required /></label>
      {error ? <p className="apply-form__error">{error}</p> : null}
      {notice ? <p className="apply-form__success">{notice}</p> : null}
      {confirmUrl ? <p><a href={confirmUrl}>Bestätigungslink öffnen</a></p> : null}
      <button className="btn" type="submit">Admin anlegen</button>
    </form>
  );
}
