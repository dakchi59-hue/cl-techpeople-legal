"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { safeApplicationReturn, withReturn } from "@/lib/apply-return";

export function AuthForm({ mode, weiter = "" }: { mode: "login" | "register"; weiter?: string }) {
  const next = safeApplicationReturn(weiter);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmUrl, setConfirmUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    setConfirmUrl(null);
    try {
      const response = await fetch(mode === "login" ? "/api/auth/login" : "/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, weiter: next ?? "" }),
      });
      const data = (await response.json()) as {
        error?: string;
        notice?: string;
        confirmUrl?: string;
        confirmed?: boolean;
        role?: string;
      };
      if (!response.ok) {
        setError(data.error || "Die Anfrage ist fehlgeschlagen.");
        return;
      }
      if (mode === "register") {
        setNotice(data.notice || "Registrierung gespeichert.");
        setConfirmUrl(data.confirmUrl ?? null);
        return;
      }
      window.location.href = next || "/";
    } catch {
      setError("Netzwerkfehler. Bitte versuchen Sie es erneut.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="apply-form apply-shell" onSubmit={onSubmit}>
      {next ? (
        <p className="apply-form__hint">
          {mode === "login"
            ? "Nach der Anmeldung setzen Sie die Bewerbung für diese Stelle fort."
            : "Nach der Registrierung und der Profilpflege setzen Sie die Bewerbung für diese Stelle fort."}
        </p>
      ) : null}
      <label>
        E-Mail
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
      </label>
      <label>
        Passwort
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={8}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
        />
      </label>
      {error ? <p className="apply-form__error">{error}</p> : null}
      {notice ? <p className="apply-form__success">{notice}</p> : null}
      {confirmUrl ? (
        <p>
          <a href={confirmUrl}>Bestätigungslink öffnen</a>
        </p>
      ) : null}
      <button className="btn" type="submit" disabled={busy}>
        {mode === "login" ? "Anmelden" : "Registrieren"}
      </button>
      <p>
        {mode === "login" ? (
          <>
            Noch kein Konto? <Link href={withReturn("/registrieren", next)}>Registrieren</Link>
          </>
        ) : (
          <>
            Schon registriert? <Link href={withReturn("/anmelden", next)}>Anmelden</Link>
          </>
        )}
      </p>
    </form>
  );
}
