import { sql } from "@/lib/db";

export const LANGUAGE_LEVELS = [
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

export type Profile = {
  academicTitle: string;
  profession: string;
  gender: string;
  firstName: string;
  lastName: string;
  birthDate: string;
  nationality: string;
  availableFrom: string;
  description: string;
  country: string;
  street: string;
  district: string;
  postalCode: string;
  city: string;
  email: string;
  phone: string;
  phoneAlt: string;
  website: string;
  cvParseNote: string;
};

export type ExperienceRow = {
  dateFrom: string;
  dateTo: string;
  employer: string;
  position: string;
  description: string;
};

export type EducationRow = {
  dateFrom: string;
  dateTo: string;
  institution: string;
  diploma: string;
  description: string;
};

export type TrainingRow = {
  trainedOn: string;
  title: string;
  provider: string;
  description: string;
};

export type LanguageRow = { language: string; level: string };
export type SkillRow = { name: string; kind: string; years: string };

export type ProfileBundle = {
  profile: Profile;
  experience: ExperienceRow[];
  education: EducationRow[];
  training: TrainingRow[];
  languages: LanguageRow[];
  skills: SkillRow[];
  documents: {
    id: number;
    kind: string;
    title: string;
    description: string;
    filename: string;
  }[];
};

export async function ensureProfile(userId: number): Promise<void> {
  await sql("insert into profiles (user_id) values ($1) on conflict do nothing", [userId]);
}

export async function loadProfile(userId: number, email: string): Promise<ProfileBundle> {
  await ensureProfile(userId);
  const profiles = await sql<Record<string, string>>(
    "select * from profiles where user_id = $1",
    [userId],
  );
  const row = profiles[0] ?? {};
  const experience = await sql<Record<string, string>>(
    "select date_from, date_to, employer, position, description from profile_experience where user_id = $1 order by id",
    [userId],
  );
  const education = await sql<Record<string, string>>(
    "select date_from, date_to, institution, diploma, description from profile_education where user_id = $1 order by id",
    [userId],
  );
  const training = await sql<Record<string, string>>(
    "select trained_on, title, provider, description from profile_training where user_id = $1 order by id",
    [userId],
  );
  const languages = await sql<Record<string, string>>(
    "select language, level from profile_languages where user_id = $1 order by id",
    [userId],
  );
  const skills = await sql<Record<string, string>>(
    "select name, kind, years from profile_skills where user_id = $1 order by id",
    [userId],
  );
  const documents = await sql<{
    id: number;
    kind: string;
    title: string;
    description: string;
    filename: string;
  }>(
    "select id, kind, title, description, filename from documents where user_id = $1 order by id",
    [userId],
  );

  return {
    profile: {
      academicTitle: row.academic_title ?? "",
      profession: row.profession ?? "",
      gender: row.gender ?? "",
      firstName: row.first_name ?? "",
      lastName: row.last_name ?? "",
      birthDate: row.birth_date ?? "",
      nationality: row.nationality ?? "",
      availableFrom: row.available_from ?? "",
      description: row.description ?? "",
      country: row.country ?? "",
      street: row.street ?? "",
      district: row.district ?? "",
      postalCode: row.postal_code ?? "",
      city: row.city ?? "",
      email,
      phone: row.phone ?? "",
      phoneAlt: row.phone_alt ?? "",
      website: row.website ?? "",
      cvParseNote: row.cv_parse_note ?? "",
    },
    experience: experience.map((item) => ({
      dateFrom: item.date_from,
      dateTo: item.date_to,
      employer: item.employer,
      position: item.position,
      description: item.description,
    })),
    education: education.map((item) => ({
      dateFrom: item.date_from,
      dateTo: item.date_to,
      institution: item.institution,
      diploma: item.diploma,
      description: item.description,
    })),
    training: training.map((item) => ({
      trainedOn: item.trained_on,
      title: item.title,
      provider: item.provider,
      description: item.description,
    })),
    languages: languages.map((item) => ({
      language: item.language,
      level: item.level,
    })),
    skills: skills.map((item) => ({
      name: item.name,
      kind: item.kind,
      years: item.years,
    })),
    documents: documents.map((item) => ({
      id: Number(item.id),
      kind: item.kind,
      title: item.title,
      description: item.description,
      filename: item.filename,
    })),
  };
}

export function hasCurriculumVitae(bundle: ProfileBundle): boolean {
  return bundle.documents.some((doc) => doc.kind === "cv");
}

export function profileReadyForApply(profile: Profile): string | null {
  const required: [string, string][] = [
    [profile.profession, "Beruf"],
    [profile.gender, "Geschlecht"],
    [profile.firstName, "Vorname"],
    [profile.lastName, "Nachname"],
    [profile.birthDate, "Geburtsdatum"],
    [profile.nationality, "Nationalität"],
    [profile.availableFrom, "Verfügbar ab"],
    [profile.country, "Land"],
    [profile.street, "Straße"],
    [profile.district, "Ortsteil / Gemeinde"],
    [profile.postalCode, "Postleitzahl"],
    [profile.city, "Stadt"],
    [profile.phone, "Telefonnummer"],
  ];
  const missing = required.filter(([value]) => !value.trim()).map(([, label]) => label);
  if (missing.length) {
    return `Bitte vervollständigen Sie zuerst Ihr Profil: ${missing.join(", ")}.`;
  }
  return null;
}
