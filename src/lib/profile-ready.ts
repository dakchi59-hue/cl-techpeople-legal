import type { Profile, ProfileBundle } from "@/lib/profile";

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
