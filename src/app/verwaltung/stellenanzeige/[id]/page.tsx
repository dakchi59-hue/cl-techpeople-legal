import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JobWizard } from "@/components/JobWizard";
import { VerwaltungGate } from "@/components/VerwaltungGate";
import { isOwner } from "@/lib/admin";
import { contactFromProfile } from "@/lib/job-wizard";
import { getJobAd } from "@/lib/jobs-db";
import { loadProfile } from "@/lib/profile";
import { aiTextConfigured } from "@/lib/platform-settings";
import { getSessionUser } from "@/lib/session";

type PageProps = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "Stellenanzeige bearbeiten" };

export default async function EditJobPage({ params }: PageProps) {
  const [owner, user, aiConfigured] = await Promise.all([
    isOwner(),
    getSessionUser(),
    aiTextConfigured(),
  ]);
  if (!owner || !user) return <VerwaltungGate signedIn={Boolean(user)} />;
  const job = await getJobAd(Number((await params).id));
  if (!job) notFound();
  const profile = await loadProfile(user.id, user.email);
  return (
    <section className="section">
      <header className="page-hero" style={{ marginTop: 0 }}>
        <p className="section__eyebrow">Administration</p>
        <h1>{job.title}</h1>
        <p>Anzeige bearbeiten und danach mit Social Ads fortfahren.</p>
      </header>
      <JobWizard
        job={job}
        adminEmail={user.email}
        aiConfigured={aiConfigured}
        contact={contactFromProfile(profile.profile)}
      />
    </section>
  );
}
