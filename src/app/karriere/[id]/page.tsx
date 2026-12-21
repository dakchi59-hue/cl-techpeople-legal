import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ApplicationForm } from "@/components/ApplicationForm";
import { JobAdminPanel } from "@/components/JobAdminPanel";
import { isOwner } from "@/lib/admin";
import { getJobAd } from "@/lib/jobs-db";
import { hasCurriculumVitae, loadProfile } from "@/lib/profile";
import { getSessionUser } from "@/lib/session";

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const job = await getJobAd(Number(id));
  return { title: job?.title ?? "Stellenanzeige" };
}

export default async function JobDetailPage({ params }: PageProps) {
  const { id } = await params;
  const jobId = Number(id);
  if (!Number.isInteger(jobId)) notFound();
  const [job, user, owner] = await Promise.all([
    getJobAd(jobId),
    getSessionUser(),
    isOwner(),
  ]);
  if (!job) notFound();

  const profile = user?.confirmed ? await loadProfile(user.id, user.email) : null;
  const hasCv = profile ? hasCurriculumVitae(profile) : false;
  const profileSummary = profile
    ? `Bewerbung mit Profil: ${[profile.profile.firstName, profile.profile.lastName].filter(Boolean).join(" ") || user?.email}`
    : "";

  return (
    <>
      <header className="page-hero">
        <p className="section__eyebrow">Karriere</p>
        <h1>{job.title}</h1>
        <p>
          {[job.contract_type || job.focus, job.employment_type, job.city || job.location, job.country]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </header>
      <section className="section" style={{ paddingTop: "1rem" }}>
        <div className="about-panel">
          {job.brand_mode === "kunde" ? <p>{job.client_company}</p> : <p>CL Technology GmbH</p>}
          {job.brand_mode === "dual" && job.client_company ? <p>{job.client_company}</p> : null}
          {job.remote ? <p>Remote: {job.remote_scope || "möglich"}</p> : null}
          {job.description ? <p>{job.description}</p> : <p>{job.summary}</p>}
          {job.mission ? (
            <>
              <h2>Aufgaben</h2>
              <p>{job.mission}</p>
            </>
          ) : null}
          {job.profile ? (
            <>
              <h2>Profil</h2>
              <p>{job.profile}</p>
            </>
          ) : null}
          {job.contact_email ? (
            <p>
              Ansprechpartner: {[job.contact_first_name, job.contact_last_name].filter(Boolean).join(" ")}
              {job.contact_profession ? `, ${job.contact_profession}` : ""}
              {` · ${job.contact_email}`}
              {job.contact_phone ? ` · ${job.contact_phone}` : ""}
            </p>
          ) : null}
        </div>

        {owner ? <JobAdminPanel job={job} /> : null}

        <div id="bewerben" className="apply-shell">
          <h2>Bewerbung</h2>
          {!user ? (
            <p>
              Zum Bewerben müssen Sie angemeldet sein.{" "}
              <Link href="/anmelden" className="btn">
                Zur Anmeldung
              </Link>
            </p>
          ) : !user.confirmed ? (
            <p>Bitte bestätigen Sie zuerst Ihre E-Mail-Adresse. Bis dahin können Sie sich nicht bewerben.</p>
          ) : !hasCv ? (
            <p>
              Bitte laden Sie zuerst einen Lebenslauf in Ihrem Profil hoch.{" "}
              <Link href="/profil">Mein Profil</Link>
            </p>
          ) : (
            <Suspense fallback={<p>Formular wird geladen…</p>}>
              <ApplicationForm jobs={[job]} profileSummary={profileSummary} />
            </Suspense>
          )}
        </div>
        <p>
          <Link href="/karriere">Zurück zu den Stellenanzeigen</Link>
        </p>
      </section>
    </>
  );
}
