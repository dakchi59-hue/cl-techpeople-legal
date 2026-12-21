import type { Metadata } from "next";
import { JobCreateForm } from "@/components/JobCreateForm";
import { VerwaltungGate } from "@/components/VerwaltungGate";
import { isOwner } from "@/lib/admin";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = { title: "Neue Stellenanzeige" };

export default async function NewJobPage() {
  const [owner, user] = await Promise.all([isOwner(), getSessionUser()]);
  if (!owner) return <VerwaltungGate signedIn={Boolean(user)} />;
  return (
    <section className="section">
      <header className="page-hero" style={{ marginTop: 0 }}>
        <p className="section__eyebrow">Administration</p>
        <h1>Neue Stellenanzeige</h1>
        <p>Die Anzeige erscheint danach auf der Karriereseite.</p>
      </header>
      <JobCreateForm />
    </section>
  );
}
