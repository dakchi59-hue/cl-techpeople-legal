import type { Metadata } from "next";
import Link from "next/link";
import { ProfileEditor } from "@/components/ProfileEditor";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = { title: "Mein Profil" };

export default async function ProfilePage() {
  const user = await getSessionUser();
  if (!user) {
    return (
      <section className="section">
        <h1>Mein Profil</h1>
        <p>Bitte <Link href="/anmelden">melden Sie sich an</Link>.</p>
      </section>
    );
  }
  if (!user.confirmed) {
    return (
      <section className="section">
        <h1>Mein Profil</h1>
        <p>Bitte bestätigen Sie zuerst Ihre E-Mail-Adresse. Bis dahin ist das Profil gesperrt.</p>
      </section>
    );
  }
  return (
    <section className="section">
      <header className="page-hero" style={{ marginTop: 0 }}>
        <p className="section__eyebrow">Konto</p>
        <h1>Mein Profil</h1>
        <p>{user.email}</p>
      </header>
      <ProfileEditor />
    </section>
  );
}
