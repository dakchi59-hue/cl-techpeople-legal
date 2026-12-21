import type { Metadata } from "next";
import Link from "next/link";
import { MailSettingsForm } from "@/components/MailSettingsForm";
import { VerwaltungGate } from "@/components/VerwaltungGate";
import { isOwner } from "@/lib/admin";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = { title: "E-Mail-Einstellungen" };

export default async function MailSettingsPage() {
  const [owner, user] = await Promise.all([isOwner(), getSessionUser()]);
  if (!owner) {
    return <VerwaltungGate signedIn={Boolean(user)} />;
  }

  return (
    <section className="section">
      <header className="page-hero" style={{ marginTop: 0 }}>
        <p className="section__eyebrow">Administration</p>
        <h1>E-Mail-Einstellungen</h1>
        <p>
          SMTP-Server, Absender und Kontaktziel für Bestätigungs- und Kontaktmails.
          Port 465 verwendet SSL/TLS direkt, ohne STARTTLS.
        </p>
      </header>
      <p>
        <Link href="/verwaltung">Zurück zur Verwaltung</Link>
      </p>
      <MailSettingsForm />
    </section>
  );
}
