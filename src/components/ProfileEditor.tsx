"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { safeApplicationReturn } from "@/lib/apply-return";
import type { ProfileBundle } from "@/lib/profile";
import { hasCurriculumVitae, profileReadyForApply } from "@/lib/profile-ready";

const PANELS = [
  ["basic", "Mein Profil"],
  ["overview", "Profilvorschau"],
  ["experience", "Berufserfahrung"],
  ["education", "Studium / Diplome"],
  ["training", "Weiterbildung"],
  ["languages", "Sprachen"],
  ["skills", "Qualifikationen"],
] as const;

const LEVELS = [
  "Muttersprachlich",
  "C2",
  "C1",
  "B2",
  "B1",
  "A2",
  "A1",
  "Grundkenntnisse",
  "Fließend",
  "Verhandlungssicher",
  "Gut",
];

export function ProfileEditor({ returnTo = "" }: { returnTo?: string }) {
  const weiter = safeApplicationReturn(returnTo);
  const [panel, setPanel] = useState<(typeof PANELS)[number][0]>("basic");
  const [data, setData] = useState<ProfileBundle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function reload() {
    const response = await fetch("/api/profile");
    if (!response.ok) {
      setError("Profil konnte nicht geladen werden.");
      return;
    }
    setData((await response.json()) as ProfileBundle);
  }

  useEffect(() => {
    void reload();
  }, []);

  async function save(section: string, payload: Record<string, unknown>) {
    setError(null);
    setNotice(null);
    const response = await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ section, ...payload }),
    });
    const next = (await response.json()) as ProfileBundle & { error?: string };
    if (!response.ok) {
      setError(next.error || "Speichern fehlgeschlagen.");
      return;
    }
    setData(next);
    setNotice("Gespeichert.");
  }

  async function upload(event: FormEvent<HTMLFormElement>, kind: string) {
    event.preventDefault();
    setError(null);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    form.set("kind", kind);
    const response = await fetch("/api/profile/documents", { method: "POST", body: form });
    const next = (await response.json()) as ProfileBundle & { error?: string; note?: string };
    if (!response.ok) {
      setError(next.error || "Upload fehlgeschlagen.");
      return;
    }
    setData(next);
    setNotice(next.note || "Dokument gespeichert.");
    formElement.reset();
  }

  if (!data) return <p>Profil wird geladen…</p>;
  const p = data.profile;
  const missingProfile = profileReadyForApply(p);
  const missingCv = !hasCurriculumVitae(data);
  const canContinue = Boolean(weiter) && !missingProfile && !missingCv;

  return (
    <div className="profile-layout">
      <nav className="profile-nav" aria-label="Profilbereiche">
        {PANELS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={panel === key ? "is-active" : undefined}
            onClick={() => setPanel(key)}
          >
            {label}
          </button>
        ))}
      </nav>
      <div className="profile-panel">
        {weiter ? (
          <div className="apply-form">
            <p className="apply-form__hint">
              {canContinue
                ? "Profil und Lebenslauf sind vollständig. Sie können die Bewerbung fortsetzen."
                : "Für die Bewerbung brauchen Sie ein vollständiges Profil und einen hochgeladenen Lebenslauf."}
            </p>
            {missingProfile ? <p className="apply-form__error">{missingProfile}</p> : null}
            {missingCv ? (
              <p className="apply-form__error">Bitte laden Sie zuerst einen Lebenslauf hoch.</p>
            ) : null}
            {canContinue ? (
              <p>
                <Link href={weiter} className="btn">
                  Weiter zur Bewerbung
                </Link>
              </p>
            ) : null}
          </div>
        ) : null}
        {error ? <p className="apply-form__error">{error}</p> : null}
        {notice ? <p className="apply-form__success">{notice}</p> : null}
        {!notice && p.cvParseNote ? <p className="apply-form__hint">{p.cvParseNote}</p> : null}

        {panel === "basic" ? (
          <>
            <form
              className="apply-form"
              onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                void save("personal", { profile: Object.fromEntries(form.entries()) });
              }}
            >
              <h2>Persönliche Daten</h2>
              <label>Titel / Abschluss<input name="academicTitle" defaultValue={p.academicTitle} /></label>
              <label>Beruf *<input name="profession" defaultValue={p.profession} required /></label>
              <label>
                Geschlecht *
                <select name="gender" defaultValue={p.gender} required>
                  <option value="">Bitte wählen</option>
                  <option>weiblich</option>
                  <option>männlich</option>
                  <option>divers</option>
                </select>
              </label>
              <label>Vorname *<input name="firstName" defaultValue={p.firstName} required /></label>
              <label>Nachname *<input name="lastName" defaultValue={p.lastName} required /></label>
              <label>Geburtsdatum *<input type="date" name="birthDate" defaultValue={p.birthDate} required /></label>
              <label>Nationalität *<input name="nationality" defaultValue={p.nationality} required /></label>
              <label>Verfügbar ab *<input type="date" name="availableFrom" defaultValue={p.availableFrom} required /></label>
              <label>Kompetenzen beschreiben<textarea name="description" rows={4} defaultValue={p.description} /></label>
              <button className="btn" type="submit">Persönliche Daten speichern</button>
            </form>

            <form
              className="apply-form"
              onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                void save("contact", { profile: Object.fromEntries(form.entries()) });
              }}
            >
              <h2>Kontaktdaten</h2>
              <label>Land *<input name="country" defaultValue={p.country} required /></label>
              <label>Straße *<input name="street" defaultValue={p.street} required /></label>
              <label>Ortsteil / Gemeinde *<input name="district" defaultValue={p.district} required /></label>
              <label>Postleitzahl *<input name="postalCode" defaultValue={p.postalCode} required /></label>
              <label>Stadt *<input name="city" defaultValue={p.city} required /></label>
              <label>E-Mail-Adresse *<input type="email" name="email" defaultValue={p.email} required /></label>
              <label>Telefonnummer *<input name="phone" defaultValue={p.phone} required /></label>
              <label>Weitere Telefonnummer<input name="phoneAlt" defaultValue={p.phoneAlt} /></label>
              <label>Website<input name="website" defaultValue={p.website} /></label>
              <button className="btn" type="submit">Kontaktdaten speichern</button>
            </form>

            <div className="apply-form">
              <h2>Dokumente hochladen</h2>
              {(["cv", "diplome", "attestations"] as const).map((kind) => (
                <form key={kind} className="apply-form" onSubmit={(event) => void upload(event, kind)}>
                  <h3>
                    {kind === "cv" ? "Lebenslauf" : kind === "diplome" ? "Diplom" : "Bescheinigung"}
                  </h3>
                  <label>Titel *<input name="title" required /></label>
                  <label>Beschreibung<input name="description" /></label>
                  <label>
                    Datei *
                    <input
                      name="file"
                      type="file"
                      required
                      accept={kind === "cv" ? ".pdf,.docx,.txt" : ".pdf,.docx,.txt,.jpg,.jpeg,.png"}
                    />
                  </label>
                  <button className="btn" type="submit">Hochladen</button>
                </form>
              ))}
              <ul>
                {data.documents.map((doc) => (
                  <li key={doc.id}>
                    <a href={`/api/profile/documents/${doc.id}`}>{doc.title}</a> ({doc.filename})
                  </li>
                ))}
              </ul>
            </div>

            <form
              className="apply-form"
              onSubmit={async (event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                const response = await fetch("/api/auth/password", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    currentPassword: form.get("currentPassword"),
                    newPassword: form.get("newPassword"),
                  }),
                });
                const result = (await response.json()) as { error?: string };
                if (!response.ok) setError(result.error || "Passwort konnte nicht geändert werden.");
                else setNotice("Passwort geändert.");
              }}
            >
              <h2>Passwort ändern</h2>
              <label>Aktuelles Passwort<input type="password" name="currentPassword" required /></label>
              <label>Neues Passwort<input type="password" name="newPassword" minLength={8} required /></label>
              <button className="btn" type="submit">Passwort speichern</button>
            </form>
          </>
        ) : null}

        {panel === "overview" ? (
          <div className="about-panel">
            <h2>{[p.firstName, p.lastName].filter(Boolean).join(" ") || "Profilvorschau"}</h2>
            <p>{p.profession || "Beruf noch nicht angegeben"}</p>
            <p>Verfügbar ab: {p.availableFrom || "—"}</p>
            <p>Sprachen: {data.languages.map((item) => item.language).join(", ") || "—"}</p>
            <p>Berufserfahrung: {data.experience.length}</p>
            <p>Qualifikationen: {data.skills.length}</p>
            <p>{p.description || "Keine Kurzvorstellung hinterlegt."}</p>
          </div>
        ) : null}

        {panel !== "basic" && panel !== "overview" ? (
          <RubricForm panel={panel} data={data} onSave={save} />
        ) : null}
      </div>
    </div>
  );
}

function RubricForm({
  panel,
  data,
  onSave,
}: {
  panel: "experience" | "education" | "training" | "languages" | "skills";
  data: ProfileBundle;
  onSave: (section: string, payload: Record<string, unknown>) => Promise<void>;
}) {
  const [experience, setExperience] = useState(data.experience);
  const [education, setEducation] = useState(data.education);
  const [training, setTraining] = useState(data.training);
  const [languages, setLanguages] = useState(data.languages);
  const [skills, setSkills] = useState(data.skills);

  return (
    <form
      className="apply-form"
      onSubmit={(event) => {
        event.preventDefault();
        void onSave("rubrics", { experience, education, training, languages, skills });
      }}
    >
      {panel === "experience"
        ? experience.map((row, index) => (
            <fieldset key={index} className="apply-form">
              <label>Von<input value={row.dateFrom} onChange={(e) => setExperience(update(experience, index, { dateFrom: e.target.value }))} /></label>
              <label>Bis<input value={row.dateTo} onChange={(e) => setExperience(update(experience, index, { dateTo: e.target.value }))} /></label>
              <label>Arbeitgeber<input value={row.employer} onChange={(e) => setExperience(update(experience, index, { employer: e.target.value }))} /></label>
              <label>Stelle<input value={row.position} onChange={(e) => setExperience(update(experience, index, { position: e.target.value }))} /></label>
              <label>Beschreibung<textarea value={row.description} onChange={(e) => setExperience(update(experience, index, { description: e.target.value }))} /></label>
            </fieldset>
          ))
        : null}
      {panel === "education"
        ? education.map((row, index) => (
            <fieldset key={index} className="apply-form">
              <label>Von<input value={row.dateFrom} onChange={(e) => setEducation(update(education, index, { dateFrom: e.target.value }))} /></label>
              <label>Bis<input value={row.dateTo} onChange={(e) => setEducation(update(education, index, { dateTo: e.target.value }))} /></label>
              <label>Einrichtung<input value={row.institution} onChange={(e) => setEducation(update(education, index, { institution: e.target.value }))} /></label>
              <label>Diplom / Abschluss<input value={row.diploma} onChange={(e) => setEducation(update(education, index, { diploma: e.target.value }))} /></label>
              <label>Beschreibung<textarea value={row.description} onChange={(e) => setEducation(update(education, index, { description: e.target.value }))} /></label>
            </fieldset>
          ))
        : null}
      {panel === "training"
        ? training.map((row, index) => (
            <fieldset key={index} className="apply-form">
              <label>Datum<input value={row.trainedOn} onChange={(e) => setTraining(update(training, index, { trainedOn: e.target.value }))} /></label>
              <label>Titel<input value={row.title} onChange={(e) => setTraining(update(training, index, { title: e.target.value }))} /></label>
              <label>Anbieter<input value={row.provider} onChange={(e) => setTraining(update(training, index, { provider: e.target.value }))} /></label>
              <label>Beschreibung<textarea value={row.description} onChange={(e) => setTraining(update(training, index, { description: e.target.value }))} /></label>
            </fieldset>
          ))
        : null}
      {panel === "languages"
        ? languages.map((row, index) => (
            <fieldset key={index} className="apply-form">
              <label>Sprache<input value={row.language} onChange={(e) => setLanguages(update(languages, index, { language: e.target.value }))} /></label>
              <label>
                Niveau
                <select value={row.level} onChange={(e) => setLanguages(update(languages, index, { level: e.target.value }))}>
                  <option value="">Bitte wählen</option>
                  {LEVELS.map((level) => <option key={level}>{level}</option>)}
                </select>
              </label>
            </fieldset>
          ))
        : null}
      {panel === "skills"
        ? skills.map((row, index) => (
            <fieldset key={index} className="apply-form">
              <label>Skill / Tool<input value={row.name} onChange={(e) => setSkills(update(skills, index, { name: e.target.value }))} /></label>
              <label>
                Art
                <select value={row.kind} onChange={(e) => setSkills(update(skills, index, { kind: e.target.value }))}>
                  <option value="skill">Skill</option>
                  <option value="tool">Tool</option>
                  <option value="soft">Soft Skill</option>
                </select>
              </label>
              <label>Jahre<input value={row.years} onChange={(e) => setSkills(update(skills, index, { years: e.target.value }))} /></label>
            </fieldset>
          ))
        : null}
      <button
        type="button"
        className="btn btn--ghost"
        onClick={() => {
          if (panel === "experience") setExperience([...experience, { dateFrom: "", dateTo: "", employer: "", position: "", description: "" }]);
          if (panel === "education") setEducation([...education, { dateFrom: "", dateTo: "", institution: "", diploma: "", description: "" }]);
          if (panel === "training") setTraining([...training, { trainedOn: "", title: "", provider: "", description: "" }]);
          if (panel === "languages") setLanguages([...languages, { language: "", level: "" }]);
          if (panel === "skills") setSkills([...skills, { name: "", kind: "skill", years: "" }]);
        }}
      >
        Zeile hinzufügen
      </button>
      <button className="btn" type="submit">Speichern</button>
    </form>
  );
}

function update<T>(rows: T[], index: number, patch: Partial<T>): T[] {
  return rows.map((row, current) => (current === index ? { ...row, ...patch } : row));
}
