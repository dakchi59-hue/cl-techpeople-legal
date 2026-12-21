import type { Metadata } from "next";
import Link from "next/link";
import { EditableText } from "@/components/EditableText";
import { JobListAdminActions } from "@/components/JobListAdminActions";
import { isOwner } from "@/lib/admin";
import { listJobAds } from "@/lib/jobs-db";

export const metadata: Metadata = {
  title: "Karriere",
  description: "Offene Stellen bei CL Technology GmbH und Online-Bewerbung.",
};

export default async function KarrierePage() {
  const [jobs, owner] = await Promise.all([listJobAds(), isOwner()]);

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
              <article key={job.id} className="job">
                <Link href={`/karriere/${job.id}`}>
                  <div className="job__meta">
                    {job.focus ? <span>{job.focus}</span> : null}
                    {job.location ? <span>{job.location}</span> : null}
                    {job.employment_type ? <span>{job.employment_type}</span> : null}
                  </div>
                  <h3>{job.title}</h3>
                  <p>{job.summary}</p>
                </Link>
                {owner ? <JobListAdminActions id={job.id} /> : null}
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
