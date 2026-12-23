import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ApplyStartButton } from "@/components/ApplyStartButton";
import { VisitSourceMarker } from "@/components/VisitSourceMarker";
import { JobAdminPanel } from "@/components/JobAdminPanel";
import { isOwner } from "@/lib/admin";
import { getJobAd } from "@/lib/jobs-db";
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

  return (
    <>
      <VisitSourceMarker jobId={jobId} />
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
          <p>CL Technology GmbH</p>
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

        {!owner ? (
          <div id="bewerben" className="apply-shell">
            <h2>Bewerbung</h2>
            <p>Bewerben Sie sich auf diese Stelle. Nach dem Klick prüfen wir, ob Sie angemeldet sind.</p>
            <ApplyStartButton jobId={jobId} signedIn={Boolean(user)} />
          </div>
        ) : null}
        <p>
          <Link href="/karriere">Zurück zu den Stellenanzeigen</Link>
        </p>
      </section>
    </>
  );
}
