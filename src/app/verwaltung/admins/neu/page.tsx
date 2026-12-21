import type { Metadata } from "next";
import { CreateAdminForm } from "@/components/CreateAdminForm";
import { VerwaltungGate } from "@/components/VerwaltungGate";
import { isOwner } from "@/lib/admin";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = { title: "Neuer Admin anlegen" };

export default async function NewAdminPage() {
  const [owner, user] = await Promise.all([isOwner(), getSessionUser()]);
  if (!owner) return <VerwaltungGate signedIn={Boolean(user)} />;
  return (
    <section className="section">
      <header className="page-hero" style={{ marginTop: 0 }}>
        <p className="section__eyebrow">Administration</p>
        <h1>Neuer Admin anlegen</h1>
        <p>
          Der neue Admin erhält eine Bestätigungs-E-Mail. Nach der Bestätigung
          öffnet sich das Profil, dort kann das Passwort geändert werden.
        </p>
      </header>
      <CreateAdminForm />
    </section>
  );
}
