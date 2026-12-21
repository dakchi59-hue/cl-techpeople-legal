import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ApplicationForm } from "@/components/ApplicationForm";
import { EditableText } from "@/components/EditableText";
import { jobs } from "@/lib/jobs";

export const metadata: Metadata = {
  title: "Karriere",
  description:
    "Offene Stellen bei CL Technology GmbH und Online-Bewerbung.",
};

export default function KarrierePage() {
  return (
    <>
      <header className="page-hero">
        <EditableText k="karriere.eyebrow" as="p" className="section__eyebrow" />
        <EditableText k="karriere.title" as="h1" />
        <EditableText k="karriere.lead" as="p" />
      </header>

      <section className="section" style={{ paddingTop: "1.5rem" }}>
        <h2 className="section__title">Offene Positionen</h2>
        <p className="section__lead">
          Wählen Sie eine Stelle und senden Sie Ihre Bewerbung über das Formular
          darunter.
        </p>
        <div className="jobs">
          {jobs.map((job) => (
            <Link
              key={job.id}
              href={`/karriere?stelle=${job.id}#bewerben`}
              className="job"
            >
              <div className="job__meta">
                <span>{job.focus}</span>
                <span>{job.location}</span>
                <span>{job.type}</span>
              </div>
              <h3>{job.title}</h3>
              <p>{job.summary}</p>
            </Link>
          ))}
        </div>

        <div id="bewerben" className="apply-shell">
          <h2>Bewerbung & Registrierung</h2>
          <p>
            Füllen Sie das Formular aus. Nach dem Absenden erhalten Sie eine
            Bestätigung mit Referenznummer — Ihre Daten werden in unserer
            Bewerberdatenbank gespeichert.
          </p>
          <Suspense fallback={<p>Formular wird geladen…</p>}>
            <ApplicationForm />
          </Suspense>
        </div>
      </section>
    </>
  );
}
