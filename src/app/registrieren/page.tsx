import type { Metadata } from "next";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = { title: "Registrieren" };

export default function RegisterPage() {
  return (
    <section className="section">
      <header className="page-hero" style={{ marginTop: 0 }}>
        <p className="section__eyebrow">Konto</p>
        <h1>Registrieren</h1>
        <p>Legen Sie ein Konto mit E-Mail und Passwort an. Danach bestätigen Sie Ihre Adresse.</p>
      </header>
      <AuthForm mode="register" />
    </section>
  );
}
