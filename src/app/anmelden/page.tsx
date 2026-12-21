import type { Metadata } from "next";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = { title: "Anmelden" };

export default function LoginPage() {
  return (
    <section className="section">
      <header className="page-hero" style={{ marginTop: 0 }}>
        <p className="section__eyebrow">Konto</p>
        <h1>Anmelden</h1>
        <p>Melden Sie sich mit Ihrer bestätigten E-Mail-Adresse an.</p>
      </header>
      <AuthForm mode="login" />
    </section>
  );
}
