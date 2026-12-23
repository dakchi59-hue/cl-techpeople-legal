import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ApplicationForm } from "@/components/ApplicationForm";
import { VisitSourceMarker } from "@/components/VisitSourceMarker";
import { applicationPath, withReturn } from "@/lib/apply-return";
import { getJobAd } from "@/lib/jobs-db";
import { hasCurriculumVitae, loadProfile, profileReadyForApply } from "@/lib/profile";
import { choiceList, loadScreeningQuestions, screeningKind } from "@/lib/screening";
import { getSessionUser } from "@/lib/session";

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const job = await getJobAd(Number(id));
  return { title: job ? `Bewerbung: ${job.title}` : "Bewerbung" };
}

export default async function ApplyPage({ params }: PageProps) {
  const { id } = await params;
  const jobId = Number(id);
  if (!Number.isInteger(jobId)) notFound();
  const job = await getJobAd(jobId);
  if (!job) notFound();

  const next = applicationPath(jobId);
  const user = await getSessionUser();
  if (!user) redirect(withReturn("/anmelden", next));
  if (user.role === "admin") {
    return (
      <section className="section">
        <header className="page-hero" style={{ marginTop: 0 }}>
          <p className="section__eyebrow">Karriere</p>
          <h1>Bewerbung</h1>
        </header>
        <p>Admins bewerben sich nicht über diese Schaltfläche.</p>
        <p>
          <Link href={`/karriere/${jobId}`}>Zurück zur Stellenanzeige</Link>
        </p>
      </section>
    );
  }
  if (!user.confirmed) {
    return (
      <section className="section">
        <header className="page-hero" style={{ marginTop: 0 }}>
          <p className="section__eyebrow">Karriere</p>
          <h1>Bewerbung</h1>
        </header>
        <p>Bitte bestätigen Sie zuerst Ihre E-Mail-Adresse. Bis dahin können Sie sich nicht bewerben.</p>
      </section>
    );
  }

  const profile = await loadProfile(user.id, user.email);
  if (profileReadyForApply(profile.profile) || !hasCurriculumVitae(profile)) {
    redirect(withReturn("/profil", next));
  }

  const cv = profile.documents.find((doc) => doc.kind === "cv");
  const person = [profile.profile.firstName, profile.profile.lastName].filter(Boolean).join(" ");
  const questions = (await loadScreeningQuestions(jobId))
    .filter((question) => question.active)
    .map((question) => ({
      id: question.id,
      question: question.question,
      kind: screeningKind(question.kind),
      choices: JSON.stringify(choiceList(question.choices)),
      required: question.required !== false,
    }));

  return (
    <section className="section">
      <header className="page-hero" style={{ marginTop: 0 }}>
        <p className="section__eyebrow">Karriere</p>
        <h1>Bewerbung</h1>
        <p>{job.title}</p>
      </header>
      <VisitSourceMarker jobId={jobId} />
      <div className="apply-shell">
        <ApplicationForm
          job={job}
          profileName={person || user.email}
          cvTitle={cv?.title || cv?.filename || "Lebenslauf"}
          cvFilename={cv?.filename || ""}
          questions={questions}
        />
      </div>
      <p>
        <Link href={`/karriere/${jobId}`}>Zurück zur Stellenanzeige</Link>
      </p>
    </section>
  );
}
