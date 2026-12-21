import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ApplicationForm } from "@/components/ApplicationForm";
import { EditableText } from "@/components/EditableText";
import { listJobAds } from "@/lib/jobs-db";
import { loadProfile } from "@/lib/profile";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Karriere",
  description: "Offene Stellen bei CL Technology GmbH und Online-Bewerbung.",
};

export default async function KarrierePage() {
  const [jobs, user] = await Promise.all([listJobAds(), getSessionUser()]);
  const profile = user?.confirmed ? await loadProfile(user.id, user.email) : null;
  const profileSummary = profile
    ? `Bewerbung mit Profil: ${[profile.profile.firstName, profile.profile.lastName].filter(Boolean).join(" ") || user?.email}`
    : "";

  return (
    <>
      <header className="page-hero">
        <EditableText k="karriere.eyebrow" as="p" className="section__eyebrow" />
        <EditableText k="karriere.title" as="h1" />
        <EditableText k="karriere.lead" as="p" />
      </header>

      <section className="section" style={{ paddingTop: "1.5rem" }}>
        <h2 className="section__title">Offene Positionen</h2>
        {jobs.length === 0 ? (
          <p className="section__lead">
            Derzeit sind keine Stellenanzeigen veröffentlicht.
          </p>
        ) : (
          <div className="jobs">
            {jobs.map((job) => (
              <Link key={job.id} href={`/karriere?stelle=${job.id}#bewerben`} className="job">
                <div className="job__meta">
                  {job.focus ? <span>{job.focus}</span> : null}
                  {job.location ? <span>{job.location}</span> : null}
                  {job.employment_type ? <span>{job.employment_type}</span> : null}
                </div>
                <h3>{job.title}</h3>
                <p>{job.summary}</p>
              </Link>
            ))}
          </div>
        )}

        <div id="bewerben" className="apply-shell">
          <h2>Bewerbung</h2>
          {!user ? (
            <p>
              Zum Bewerben benötigen Sie ein bestätigtes Konto.{" "}
              <Link href="/registrieren">Registrieren</Link> oder{" "}
              <Link href="/anmelden">anmelden</Link>.
            </p>
          ) : !user.confirmed ? (
            <p>Bitte bestätigen Sie zuerst Ihre E-Mail-Adresse. Bis dahin können Sie sich nicht bewerben.</p>
          ) : (
            <>
              <p>
                Die Bewerbung verwendet Ihr Profil. Bitte prüfen Sie Ihre Angaben unter{" "}
                <Link href="/profil">Mein Profil</Link>.
              </p>
              <Suspense fallback={<p>Formular wird geladen…</p>}>
                <ApplicationForm jobs={jobs} profileSummary={profileSummary} />
              </Suspense>
            </>
          )}
        </div>
      </section>
    </>
  );
}
