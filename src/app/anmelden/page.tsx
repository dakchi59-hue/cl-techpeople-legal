import type { Metadata } from "next";
import { AuthForm } from "@/components/AuthForm";
import { safeApplicationReturn } from "@/lib/apply-return";

export const metadata: Metadata = { title: "Anmelden" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ weiter?: string }>;
}) {
  const weiter = safeApplicationReturn((await searchParams).weiter) ?? "";
  return (
    <section className="section">
      <header className="page-hero" style={{ marginTop: 0 }}>
        <p className="section__eyebrow">Konto</p>
        <h1>Anmelden</h1>
        <p>
          {weiter
            ? "Melden Sie sich an, um die Bewerbung fortzusetzen."
            : "Melden Sie sich mit Ihrer bestätigten E-Mail-Adresse an."}
        </p>
      </header>
      <AuthForm mode="login" weiter={weiter} />
    </section>
  );
}
