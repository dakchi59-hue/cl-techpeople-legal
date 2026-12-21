import type { Metadata } from "next";
import { JobWizard } from "@/components/JobWizard";
import { VerwaltungGate } from "@/components/VerwaltungGate";
import { isOwner } from "@/lib/admin";
import { aiTextConfigured } from "@/lib/platform-settings";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = { title: "Neue Stellenanzeige" };

export default async function NewJobPage() {
  const [owner, user, aiConfigured] = await Promise.all([
    isOwner(),
    getSessionUser(),
    aiTextConfigured(),
  ]);
  if (!owner) return <VerwaltungGate signedIn={Boolean(user)} />;
  return (
    <section className="section">
      <header className="page-hero" style={{ marginTop: 0 }}>
        <p className="section__eyebrow">Administration</p>
        <h1>Neue Stellenanzeige</h1>
        <p>Fünf Schritte: Eckdaten, Anzeige, Social Ads, Screening und Meta Setup.</p>
      </header>
      <JobWizard adminEmail={user?.email ?? ""} aiConfigured={aiConfigured} />
    </section>
  );
}
