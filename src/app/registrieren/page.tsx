import type { Metadata } from "next";
import { AuthForm } from "@/components/AuthForm";
import { safeApplicationReturn } from "@/lib/apply-return";

export const metadata: Metadata = { title: "Registrieren" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ weiter?: string }>;
}) {
  const weiter = safeApplicationReturn((await searchParams).weiter) ?? "";
  return (
    <section className="section">
      <header className="page-hero" style={{ marginTop: 0 }}>
        <p className="section__eyebrow">Konto</p>
        <h1>Registrieren</h1>
        <p>
          {weiter
            ? "Legen Sie ein Konto an. Danach vervollständigen Sie Ihr Profil und setzen die Bewerbung fort."
            : "Legen Sie ein Konto mit E-Mail und Passwort an. Danach bestätigen Sie Ihre Adresse."}
        </p>
      </header>
      <AuthForm mode="register" weiter={weiter} />
    </section>
  );
}
