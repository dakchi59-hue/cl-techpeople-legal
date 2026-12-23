"use client";

import { FormEvent, useRef, useState } from "react";

export function ContactForm({ initialMessage = "" }: { initialMessage?: string }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState(initialMessage);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const submittingRef = useRef(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, message }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };
      if (!response.ok) {
        setError(data.error || "Die Nachricht konnte nicht gesendet werden.");
        return;
      }
      setSuccess(data.message || "Ihre Nachricht wurde erfolgreich übermittelt.");
      setName("");
      setEmail("");
      setPhone("");
      setMessage(initialMessage);
    } catch {
      setError("Die Nachricht konnte nicht gesendet werden.");
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <form className="apply-form" onSubmit={onSubmit}>
      <label>
        Name
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
          required
        />
      </label>
      <label>
        E-Mail
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
        />
      </label>
      <label>
        Telefon (optional)
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          autoComplete="tel"
        />
      </label>
      <label>
        Nachricht
        <textarea
          value={message}
          rows={6}
          onChange={(e) => setMessage(e.target.value)}
          required
        />
      </label>
      {error ? <p className="apply-form__error">{error}</p> : null}
      {success ? <p className="apply-form__success">{success}</p> : null}
      <button type="submit" className="btn" disabled={submitting}>
        {submitting ? "Wird gesendet…" : "Nachricht senden"}
      </button>
    </form>
  );
}
