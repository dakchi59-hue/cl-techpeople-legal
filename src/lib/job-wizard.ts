export const CONTRACT_TYPES = [
  "Festanstellung",
  "Arbeitnehmerüberlassung",
  "Freiberufler",
  "Ausbildung",
] as const;

export const SCHEDULE_TYPES = ["Vollzeit", "Teilzeit", "Werkstudent", "Minijob"] as const;

export const BRAND_MODES = [
  { id: "org", label: "Nur CL Technology GmbH" },
  { id: "dual", label: "CL Technology GmbH und Kunde" },
  { id: "kunde", label: "Nur Kunde" },
] as const;

export const COUNTRIES = [
  "Deutschland",
  "Österreich",
  "Schweiz",
  "Frankreich",
  "Niederlande",
  "Belgien",
  "Luxemburg",
  "Spanien",
  "Italien",
  "Polen",
];

export type JobWizardInput = {
  title: string;
  contractType: string;
  scheduleType: string;
  country: string;
  city: string;
  remote: boolean;
  remoteScope: string;
  description: string;
  mission: string;
  profile: string;
  brandMode: string;
};

export type JobContact = {
  firstName: string;
  lastName: string;
  profession: string;
  email: string;
  phone: string;
};

export const COMPANY_NAME = "CL Technology GmbH";

export function contactFromProfile(profile: {
  firstName: string;
  lastName: string;
  profession: string;
  email: string;
  phone: string;
}): JobContact {
  return {
    firstName: profile.firstName.trim(),
    lastName: profile.lastName.trim(),
    profession: profile.profession.trim(),
    email: profile.email.trim().toLowerCase(),
    phone: profile.phone.trim(),
  };
}

export function missingContactMessage(contact: JobContact): string | null {
  const missing = [
    [contact.firstName, "Vorname"],
    [contact.lastName, "Nachname"],
    [contact.profession, "Beruf"],
    [contact.email, "E-Mail"],
    [contact.phone, "Telefonnummer"],
  ]
    .filter(([value]) => !value)
    .map(([, label]) => label);
  if (!missing.length) return null;
  return `Im Profil fehlen Kontaktdaten: ${missing.join(", ")}. Bitte ergänzen Sie Ihr Profil, bevor Sie die Anzeige speichern.`;
}

export function clean(value: unknown, max = 200): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function readWizardInput(body: Record<string, unknown>): JobWizardInput {
  return {
    title: clean(body.title, 200),
    contractType: clean(body.contractType, 80),
    scheduleType: clean(body.scheduleType, 80),
    country: clean(body.country, 80) || "Deutschland",
    city: clean(body.city, 120),
    remote: body.remote === true || body.remote === "true" || body.remote === "on",
    remoteScope: clean(body.remoteScope, 160),
    description: clean(body.description, 8000),
    mission: clean(body.mission, 8000),
    profile: clean(body.profile, 8000),
    brandMode: clean(body.brandMode, 20) || "org",
  };
}

export function validateWizard(input: JobWizardInput): string | null {
  const required: [string, string][] = [
    [input.title, "Titel"],
    [input.contractType, "Vertragsart"],
    [input.scheduleType, "Arbeitszeit"],
    [input.country, "Land"],
    [input.city, "Stadt"],
    [input.description, "Stellenbeschreibung"],
    [input.mission, "Aufgaben"],
    [input.profile, "Profil"],
  ];
  const missing = required.filter(([value]) => !value).map(([, label]) => label);
  if (missing.length) return `Bitte füllen Sie alle Pflichtfelder aus: ${missing.join(", ")}.`;
  if (!CONTRACT_TYPES.includes(input.contractType as (typeof CONTRACT_TYPES)[number])) {
    return "Bitte wählen Sie eine Vertragsart.";
  }
  if (!SCHEDULE_TYPES.includes(input.scheduleType as (typeof SCHEDULE_TYPES)[number])) {
    return "Bitte wählen Sie eine Arbeitszeit.";
  }
  if (!["org", "dual", "kunde"].includes(input.brandMode)) {
    return "Bitte wählen Sie die Markendarstellung.";
  }
  if (input.remote && !input.remoteScope) {
    return "Bitte geben Sie den Umfang der Remote-Arbeit an.";
  }
  return null;
}

export function buildReference(title: string, email: string): string {
  const initials = email
    .split("@")[0]
    .split(/[._-]+/)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
    .slice(0, 3) || "CL";
  const abbrev = title
    .replace(/[^A-Za-zÄÖÜäöüß0-9 ]/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.slice(0, 3).toUpperCase())
    .join("")
    .slice(0, 9) || "JOB";
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  return `${initials}-${abbrev}-${date}`;
}

export function publicSummary(description: string): string {
  return description.replace(/\s+/g, " ").trim().slice(0, 240);
}
