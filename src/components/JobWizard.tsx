"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { WizardSteps } from "@/components/WizardSteps";
import {
  BRAND_MODES,
  CONTRACT_TYPES,
  COUNTRIES,
  SCHEDULE_TYPES,
  buildReference,
} from "@/lib/job-wizard";
import type { JobAd } from "@/lib/jobs-db";

type ClientContact = {
  id: number;
  first_name: string;
  last_name: string;
  profession: string;
  email: string;
  phone: string;
};

const empty = {
  title: "",
  contractType: "Festanstellung",
  scheduleType: "Vollzeit",
  country: "Deutschland",
  city: "",
  remote: false,
  remoteScope: "",
  clientCompany: "",
  clientFirstName: "",
  clientLastName: "",
  clientProfession: "",
  clientEmail: "",
  clientPhone: "",
  description: "",
  mission: "",
  profile: "",
  brandMode: "org",
  contactFirstName: "",
  contactLastName: "",
  contactProfession: "",
  contactEmail: "",
  contactPhone: "",
};

export function JobWizard({
  job,
  adminEmail,
  aiConfigured,
}: {
  job?: JobAd;
  adminEmail: string;
  aiConfigured: boolean;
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
          clientCompany: job.client_company,
          clientFirstName: job.client_first_name,
          clientLastName: job.client_last_name,
          clientProfession: job.client_profession,
          clientEmail: job.client_email,
          clientPhone: job.client_phone,
          description: job.description,
          mission: job.mission,
          profile: job.profile,
          brandMode: job.brand_mode || "org",
          contactFirstName: job.contact_first_name,
          contactLastName: job.contact_last_name,
          contactProfession: job.contact_profession,
          contactEmail: job.contact_email || adminEmail,
          contactPhone: job.contact_phone,
        }
      : { ...empty, contactEmail: adminEmail },
  );
  const [companies, setCompanies] = useState<string[]>([]);
  const [contacts, setContacts] = useState<ClientContact[]>([]);
  const [instruction, setInstruction] = useState("");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const reference = useMemo(
    () => job?.reference || buildReference(form.title || "Stelle", adminEmail),
    [adminEmail, form.title, job?.reference],
  );

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  useEffect(() => {
    void fetch("/api/jobs/clients")
      .then((response) => response.json())
      .then((data: { companies?: { name: string }[] }) => {
        setCompanies((data.companies ?? []).map((item) => item.name));
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!form.clientCompany) {
      setContacts([]);
      return;
    }
    void fetch(`/api/jobs/clients?company=${encodeURIComponent(form.clientCompany)}`)
      .then((response) => response.json())
      .then((data: { contacts?: ClientContact[] }) => setContacts(data.contacts ?? []))
      .catch(() => undefined);
  }, [form.clientCompany]);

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
          <label>
            Kundenunternehmen *
            <input list="client-companies" value={form.clientCompany} onChange={(e) => set("clientCompany", e.target.value)} required />
            <datalist id="client-companies">
              {companies.map((name) => <option key={name} value={name} />)}
            </datalist>
          </label>
          {contacts.length ? (
            <label>
              Vorhandener Kundenkontakt
              <select
                defaultValue=""
                onChange={(e) => {
                  const contact = contacts.find((item) => String(item.id) === e.target.value);
                  if (!contact) return;
                  setForm((current) => ({
                    ...current,
                    clientFirstName: contact.first_name,
                    clientLastName: contact.last_name,
                    clientProfession: contact.profession,
                    clientEmail: contact.email,
                    clientPhone: contact.phone,
                  }));
                }}
              >
                <option value="">Kontakt wählen</option>
                {contacts.map((contact) => (
                  <option key={contact.id} value={contact.id}>
                    {contact.first_name} {contact.last_name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <label>Vorname Kundenkontakt *<input value={form.clientFirstName} onChange={(e) => set("clientFirstName", e.target.value)} required /></label>
          <label>Nachname Kundenkontakt *<input value={form.clientLastName} onChange={(e) => set("clientLastName", e.target.value)} required /></label>
          <label>Funktion Kundenkontakt *<input value={form.clientProfession} onChange={(e) => set("clientProfession", e.target.value)} required /></label>
          <label>E-Mail Kundenkontakt *<input type="email" value={form.clientEmail} onChange={(e) => set("clientEmail", e.target.value)} required /></label>
          <label>Telefon Kundenkontakt *<input value={form.clientPhone} onChange={(e) => set("clientPhone", e.target.value)} required /></label>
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
          <label>Vorname Ansprechpartner *<input value={form.contactFirstName} onChange={(e) => set("contactFirstName", e.target.value)} required /></label>
          <label>Nachname Ansprechpartner *<input value={form.contactLastName} onChange={(e) => set("contactLastName", e.target.value)} required /></label>
          <label>Funktion Ansprechpartner *<input value={form.contactProfession} onChange={(e) => set("contactProfession", e.target.value)} required /></label>
          <label>E-Mail Ansprechpartner *<input type="email" value={form.contactEmail} onChange={(e) => set("contactEmail", e.target.value)} required /></label>
          <label>Telefon Ansprechpartner *<input value={form.contactPhone} onChange={(e) => set("contactPhone", e.target.value)} required /></label>
          <p className="apply-form__hint">Referenz: {reference}</p>
          <label>KI-Überarbeitung<input value={instruction} onChange={(e) => setInstruction(e.target.value)} /></label>
          {feedback ? <p className="apply-form__success">{feedback}</p> : null}
          {error ? <p className="apply-form__error">{error}</p> : null}
          <div className="hero__actions">
            <button className="btn btn--ghost" type="button" onClick={() => setStep(1)}>Zurück</button>
            <button className="btn btn--ghost" type="button" disabled={busy} onClick={() => void runAi("revise")}>
              Texte mit KI überarbeiten
            </button>
            <button className="btn" type="submit" disabled={busy}>Speichern und weiter zu Social Ads</button>
          </div>
        </form>
      )}
    </div>
  );
}
