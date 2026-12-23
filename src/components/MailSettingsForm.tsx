"use client";

import { FormEvent, useEffect, useState } from "react";

type MailSettings = {
  host: string;
  port: number;
  encryption: "ssl" | "starttls" | "none";
  username: string;
  sender: string;
  replyTo: string;
  contactTo: string;
  passwordSet: boolean;
  saved: boolean;
  source: "database" | "environment" | "defaults";
};

export function MailSettingsForm() {
  const [settings, setSettings] = useState<MailSettings | null>(null);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    void fetch("/api/admin/mail")
      .then(async (response) => {
        const data = (await response.json()) as MailSettings & { error?: string };
        if (!response.ok) throw new Error(data.error || "Einstellungen konnten nicht geladen werden.");
        setSettings(data);
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!settings) return;
    setError(null);
    setNotice(null);
    const response = await fetch("/api/admin/mail", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...settings, password }),
    });
    const data = (await response.json()) as MailSettings & { error?: string };
    if (!response.ok) {
      setError(data.error || "Speichern fehlgeschlagen.");
      return;
    }
    setSettings(data);
    setPassword("");
    setNotice("E-Mail-Einstellungen gespeichert.");
  }

  if (!settings) return <p>{error || "Einstellungen werden geladen…"}</p>;

  return (
    <form className="apply-form" onSubmit={onSubmit}>
      <p className="apply-form__hint">
        {settings.saved
          ? "Gespeicherte Servereinstellungen. Ein leeres Passwortfeld behält das aktuelle Passwort."
          : "Noch keine gespeicherten Einstellungen. Bis zum Speichern gelten die SMTP-Umgebungsvariablen, falls gesetzt. Die angezeigten Werte sind die vorgesehenen Standardwerte."}
      </p>
      <label>SMTP-Host<input value={settings.host} onChange={(e) => setSettings({ ...settings, host: e.target.value })} required /></label>
      <label>Port<input type="number" min={1} max={65535} value={settings.port} onChange={(e) => setSettings({ ...settings, port: Number(e.target.value) })} required /></label>
      <label>
        Verschlüsselung
        <select
          value={settings.encryption}
          onChange={(e) => setSettings({ ...settings, encryption: e.target.value as MailSettings["encryption"] })}
        >
          <option value="ssl">SSL/TLS</option>
          <option value="starttls">STARTTLS</option>
          <option value="none">Keine</option>
        </select>
      </label>
      <label>Benutzername<input value={settings.username} onChange={(e) => setSettings({ ...settings, username: e.target.value })} autoComplete="off" /></label>
      <label>
        Passwort
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          placeholder={settings.passwordSet ? "Unverändert lassen" : ""}
        />
      </label>
      {settings.passwordSet ? <p className="apply-form__hint">Ein Passwort ist gespeichert und wird nicht angezeigt.</p> : null}
      <label>Absender<input value={settings.sender} onChange={(e) => setSettings({ ...settings, sender: e.target.value })} required /></label>
      <label>Antwortadresse<input value={settings.replyTo} onChange={(e) => setSettings({ ...settings, replyTo: e.target.value })} /></label>
      <label>Kontaktziel<input value={settings.contactTo} onChange={(e) => setSettings({ ...settings, contactTo: e.target.value })} /></label>
      {error ? <p className="apply-form__error">{error}</p> : null}
      {notice ? <p className="apply-form__success">{notice}</p> : null}
      <button className="btn" type="submit">Einstellungen speichern</button>
    </form>
  );
}
