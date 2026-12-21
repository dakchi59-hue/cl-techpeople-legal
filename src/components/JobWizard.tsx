"use client";

import { FormEvent, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { WizardSteps } from "@/components/WizardSteps";
import {
  BRAND_MODES,
  CONTRACT_TYPES,
  COUNTRIES,
  SCHEDULE_TYPES,
  buildReference,
  missingContactMessage,
  type JobContact,
} from "@/lib/job-wizard";
import type { JobAd } from "@/lib/jobs-db";

const empty = {
  title: "",
  contractType: "Festanstellung",
  scheduleType: "Vollzeit",
  country: "Deutschland",
  city: "",
  remote: false,
  remoteScope: "",
  description: "",
  mission: "",
  profile: "",
  brandMode: "org",
};

export function JobWizard({
  job,
  adminEmail,
  aiConfigured,
  contact,
}: {
  job?: JobAd;
  adminEmail: string;
  aiConfigured: boolean;
  contact: JobContact;
}) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(() =>
    job
      ? {
          title: job.title,
          contractType: job.contract_type || "Festanstellung",
          scheduleType: job.employment_type || "Vollzeit",
          country: job.country || "Deutschland",
          city: job.city || job.location,
          remote: Boolean(job.remote),
          remoteScope: job.remote_scope,
          description: job.description,
          mission: job.mission,
          profile: job.profile,
          brandMode: job.brand_mode || "org",
        }
      : empty,
  );
  const [instruction, setInstruction] = useState("");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const contactMessage = missingContactMessage(contact);
  const reference = useMemo(
    () => job?.reference || buildReference(form.title || "Stelle", adminEmail),
    [adminEmail, form.title, job?.reference],
  );

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function runAi(mode: "generate" | "revise") {
    setBusy(true);
    setError(null);
    const response = await fetch("/api/jobs/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, mode, instruction }),
    });
    const data = (await response.json()) as {
      error?: string;
      description?: string;
      mission?: string;
      profile?: string;
      feedback?: string;
    };
    setBusy(false);
    if (!response.ok) {
      setError(data.error || "KI ist nicht eingerichtet. Sie können die Anzeigentexte von Hand schreiben.");
      return;
    }
    setForm((current) => ({
      ...current,
      description: data.description || current.description,
      mission: data.mission || current.mission,
      profile: data.profile || current.profile,
    }));
    setFeedback(data.feedback || "");
    setStep(2);
  }

  async function onSave(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const response = await fetch(job ? `/api/jobs/${job.id}` : "/api/jobs", {
      method: job ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = (await response.json()) as { error?: string; id?: number };
    setBusy(false);
    if (!response.ok || !data.id) {
      setError(data.error || "Speichern fehlgeschlagen.");
      return;
    }
    router.push(`/verwaltung/stellenanzeige/${data.id}/social`);
    router.refresh();
  }

  return (
    <div>
      <WizardSteps current={step} jobId={job?.id} />
      {!aiConfigured ? (
        <p className="apply-form__hint">
          KI ist nicht eingerichtet. Sie können die Anzeigentexte von Hand schreiben.
        </p>
      ) : null}
      {contactMessage ? (
        <p className="apply-form__error">
          {contactMessage}{" "}
          <Link href="/profil">Mein Profil</Link>
        </p>
      ) : (
        <p className="apply-form__hint">
          Ansprechpartner aus Ihrem Profil: {[contact.firstName, contact.lastName].filter(Boolean).join(" ")}
          {contact.profession ? `, ${contact.profession}` : ""}
          {contact.email ? ` · ${contact.email}` : ""}
          {contact.phone ? ` · ${contact.phone}` : ""}
        </p>
      )}
      {step === 1 ? (
        <form
          className="apply-form"
          onSubmit={(event) => {
            event.preventDefault();
            setStep(2);
          }}
        >
          <label>Titel *<input value={form.title} onChange={(e) => set("title", e.target.value)} required /></label>
          <label>
            Vertragsart *
            <select value={form.contractType} onChange={(e) => set("contractType", e.target.value)}>
              {CONTRACT_TYPES.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label>
            Arbeitszeit *
            <select value={form.scheduleType} onChange={(e) => set("scheduleType", e.target.value)}>
              {SCHEDULE_TYPES.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label>
            Land *
            <select value={form.country} onChange={(e) => set("country", e.target.value)}>
              {COUNTRIES.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label>Stadt *<input value={form.city} onChange={(e) => set("city", e.target.value)} required /></label>
          <label className="apply-form__check">
            <input type="checkbox" checked={form.remote} onChange={(e) => set("remote", e.target.checked)} />
            <span>Remote möglich</span>
          </label>
          {form.remote ? (
            <label>Remote-Umfang *<input value={form.remoteScope} onChange={(e) => set("remoteScope", e.target.value)} required /></label>
          ) : null}
          <label>Zusätzliche KI-Anweisung<input value={instruction} onChange={(e) => setInstruction(e.target.value)} /></label>
          {error ? <p className="apply-form__error">{error}</p> : null}
          <div className="hero__actions">
            <button className="btn" type="button" disabled={busy} onClick={() => void runAi("generate")}>
              KI-Texte erzeugen
            </button>
            <button className="btn btn--ghost" type="submit">Weiter zur Anzeige</button>
          </div>
        </form>
      ) : (
        <form className="apply-form" onSubmit={onSave}>
          <label>Stellenbeschreibung *<textarea rows={6} value={form.description} onChange={(e) => set("description", e.target.value)} required /></label>
          <label>Aufgaben *<textarea rows={6} value={form.mission} onChange={(e) => set("mission", e.target.value)} required /></label>
          <label>Profil *<textarea rows={6} value={form.profile} onChange={(e) => set("profile", e.target.value)} required /></label>
          <label>
            Markendarstellung
            <select value={form.brandMode} onChange={(e) => set("brandMode", e.target.value)}>
              {BRAND_MODES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
          </label>
          <p className="apply-form__hint">Referenz: {reference}</p>
          <label>KI-Überarbeitung<input value={instruction} onChange={(e) => setInstruction(e.target.value)} /></label>
          {feedback ? <p className="apply-form__success">{feedback}</p> : null}
          {error ? <p className="apply-form__error">{error}</p> : null}
          <div className="hero__actions">
            <button className="btn btn--ghost" type="button" onClick={() => setStep(1)}>Zurück</button>
            <button className="btn btn--ghost" type="button" disabled={busy} onClick={() => void runAi("revise")}>
              Texte mit KI überarbeiten
            </button>
            <button className="btn" type="submit" disabled={busy || Boolean(contactMessage)}>
              Speichern und weiter zu Social Ads
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
