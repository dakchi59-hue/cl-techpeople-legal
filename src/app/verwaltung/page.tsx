import type { Metadata } from "next";
import Link from "next/link";
import { VerwaltungGate } from "@/components/VerwaltungGate";
import { isOwner } from "@/lib/admin";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = { title: "Verwaltung" };

export default async function VerwaltungPage() {
  const [owner, user] = await Promise.all([isOwner(), getSessionUser()]);

  if (!owner) {
    return <VerwaltungGate signedIn={Boolean(user)} />;
  }

  return (
    <section className="section">
      <header className="page-hero" style={{ marginTop: 0 }}>
        <p className="section__eyebrow">Administration</p>
        <h1>Verwaltung</h1>
        <p>
          Stellenanzeigen, Admins, Schulungen und Produkte verwalten.
          Seitentexte bearbeiten Sie über „Texte bearbeiten“ in der Leiste.
        </p>
      </header>
      <div className="jobs">
        <Link href="/verwaltung/stellenanzeige" className="job">
          <h3>Neue Stellenanzeige</h3>
          <p>Assistent mit Eckdaten, KI, Social Ads, Screening und Meta Setup.</p>
        </Link>
        <Link href="/verwaltung/bewerbungen" className="job">
          <h3>Bewerbungen</h3>
          <p>Bewerber je Stellenanzeige nach Matching ansehen.</p>
        </Link>
        <Link href="/verwaltung/admins/neu" className="job">
          <h3>Neuer Admin anlegen</h3>
          <p>Weiteren Admin mit Bestätigungs-E-Mail anlegen.</p>
        </Link>
        <Link href="/verwaltung/schulungen" className="job">
          <h3>Schulungen</h3>
          <p>Schulungen anlegen, öffnen, bearbeiten oder löschen.</p>
        </Link>
        <Link href="/verwaltung/produkte" className="job">
          <h3>Produkte</h3>
          <p>Produkte anlegen, öffnen, bearbeiten oder löschen.</p>
        </Link>
        <Link href="/verwaltung/mail" className="job">
          <h3>E-Mail-Einstellungen</h3>
          <p>Mailserver und Kontaktziel bearbeiten.</p>
        </Link>
        <Link href="/verwaltung/plattformen" className="job">
          <h3>Plattform-Setup</h3>
          <p>Meta, KI und weitere Plattformen einrichten.</p>
        </Link>
      </div>
    </section>
  );
}
