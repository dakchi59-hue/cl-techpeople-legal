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

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type JobWizardInput = {
  title: string;
  contractType: string;
  scheduleType: string;
  country: string;
  city: string;
  remote: boolean;
  remoteScope: string;
  clientCompany: string;
  clientFirstName: string;
  clientLastName: string;
  clientProfession: string;
  clientEmail: string;
  clientPhone: string;
  description: string;
  mission: string;
  profile: string;
  brandMode: string;
  contactFirstName: string;
  contactLastName: string;
  contactProfession: string;
  contactEmail: string;
  contactPhone: string;
};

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
    clientCompany: clean(body.clientCompany, 200),
    clientFirstName: clean(body.clientFirstName, 80),
    clientLastName: clean(body.clientLastName, 80),
    clientProfession: clean(body.clientProfession, 120),
    clientEmail: clean(body.clientEmail, 160).toLowerCase(),
    clientPhone: clean(body.clientPhone, 60),
    description: clean(body.description, 8000),
    mission: clean(body.mission, 8000),
    profile: clean(body.profile, 8000),
    brandMode: clean(body.brandMode, 20) || "org",
    contactFirstName: clean(body.contactFirstName, 80),
    contactLastName: clean(body.contactLastName, 80),
    contactProfession: clean(body.contactProfession, 120),
    contactEmail: clean(body.contactEmail, 160).toLowerCase(),
    contactPhone: clean(body.contactPhone, 60),
  };
}

export function validateWizard(input: JobWizardInput): string | null {
  const required: [string, string][] = [
    [input.title, "Titel"],
    [input.contractType, "Vertragsart"],
    [input.scheduleType, "Arbeitszeit"],
    [input.country, "Land"],
    [input.city, "Stadt"],
    [input.clientCompany, "Kundenunternehmen"],
    [input.clientFirstName, "Vorname des Kundenkontakts"],
    [input.clientLastName, "Nachname des Kundenkontakts"],
    [input.clientProfession, "Funktion des Kundenkontakts"],
    [input.clientEmail, "E-Mail des Kundenkontakts"],
    [input.clientPhone, "Telefon des Kundenkontakts"],
    [input.description, "Stellenbeschreibung"],
    [input.mission, "Aufgaben"],
    [input.profile, "Profil"],
    [input.contactFirstName, "Vorname des Ansprechpartners"],
    [input.contactLastName, "Nachname des Ansprechpartners"],
    [input.contactProfession, "Funktion des Ansprechpartners"],
    [input.contactEmail, "E-Mail des Ansprechpartners"],
    [input.contactPhone, "Telefon des Ansprechpartners"],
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
  if (!EMAIL_RE.test(input.clientEmail) || !EMAIL_RE.test(input.contactEmail)) {
    return "Bitte geben Sie gültige E-Mail-Adressen an.";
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
