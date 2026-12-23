"use client";

import { useEffect, useState } from "react";

type JobOption = { id: number; title: string; city: string };

type Applicant = {
  applicationId: number;
  reference: string;
  name: string;
  jobTitle: string;
  email: string;
  phone: string;
  location: string;
  availability: string;
  matchingLabel: string;
  cvHref: string;
  profileHref: string;
  sourceLabel: string;
};

export function ApplicationsAdmin() {
  const [jobs, setJobs] = useState<JobOption[]>([]);
  const [jobId, setJobId] = useState("");
  const [applicants, setApplicants] = useState<Applicant[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void fetch("/api/admin/applications")
      .then((response) => response.json())
      .then((data: { jobs?: JobOption[] }) => setJobs(data.jobs ?? []))
      .catch(() => setError("Die Stellenanzeigen konnten nicht geladen werden."));
  }, []);

  async function search() {
    setError(null);
    if (!jobId) {
      setError("Bitte wählen Sie eine Stellenanzeige.");
      return;
    }
    const response = await fetch(`/api/admin/applications?jobId=${encodeURIComponent(jobId)}`);
    const data = (await response.json()) as { error?: string; applicants?: Applicant[] };
    if (!response.ok) {
      setError(data.error || "Die Bewerbungen konnten nicht geladen werden.");
      return;
    }
    setApplicants(data.applicants ?? []);
  }

  return (
    <div className="apply-form">
      <label>
        Stellenanzeige
        <select value={jobId} onChange={(event) => setJobId(event.target.value)}>
          <option value="">Bitte wählen</option>
          {jobs.map((job) => (
            <option key={job.id} value={job.id}>
              {job.title}
              {job.city ? ` · ${job.city}` : ""}
            </option>
          ))}
        </select>
      </label>
      <div className="hero__actions">
        <button className="btn" type="button" onClick={() => void search()}>
          Suchen
        </button>
      </div>
      {error ? <p className="apply-form__error">{error}</p> : null}
      {applicants ? (
        applicants.length ? (
          <div className="jobs">
            {applicants.map((applicant) => (
              <article key={applicant.applicationId} className="job">
                <h3>{applicant.name || "Ohne Namen"}</h3>
                <p>Matching: {applicant.matchingLabel}</p>
                <p>{applicant.jobTitle}</p>
                <p>{applicant.email}</p>
                {applicant.phone ? <p>{applicant.phone}</p> : null}
                {applicant.location ? <p>{applicant.location}</p> : null}
                {applicant.availability ? <p>Verfügbar ab: {applicant.availability}</p> : null}
                <p>Referenz: {applicant.reference}</p>
                <p>Quelle: {applicant.sourceLabel}</p>
                <p className="hero__actions">
                  {applicant.cvHref ? (
                    <a className="btn btn--ghost" href={applicant.cvHref}>
                      Lebenslauf
                    </a>
                  ) : null}
                  {applicant.profileHref ? (
                    <a className="btn" href={applicant.profileHref}>
                      Profil öffnen
                    </a>
                  ) : null}
                </p>
              </article>
            ))}
          </div>
        ) : (
          <p>Für diese Stellenanzeige liegen keine Bewerbungen vor.</p>
        )
      ) : null}
    </div>
  );
}
