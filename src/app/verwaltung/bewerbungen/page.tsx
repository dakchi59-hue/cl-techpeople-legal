import type { Metadata } from "next";
import { ApplicationsAdmin } from "@/components/ApplicationsAdmin";
import { VerwaltungGate } from "@/components/VerwaltungGate";
import { isOwner } from "@/lib/admin";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = { title: "Bewerbungen" };

export default async function ApplicationsPage() {
  const [owner, user] = await Promise.all([isOwner(), getSessionUser()]);
  if (!owner) return <VerwaltungGate signedIn={Boolean(user)} />;
  return (
    <section className="section">
      <header className="page-hero" style={{ marginTop: 0 }}>
        <p className="section__eyebrow">Administration</p>
        <h1>Bewerbungen</h1>
        <p>Stellenanzeige wählen und Bewerber nach Matching ansehen.</p>
      </header>
      <ApplicationsAdmin />
    </section>
  );
}
