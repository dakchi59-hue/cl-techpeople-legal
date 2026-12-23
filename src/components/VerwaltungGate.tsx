import Link from "next/link";

export function VerwaltungGate({ signedIn }: { signedIn: boolean }) {
  return (
    <section className="section">
      <header className="page-hero" style={{ marginTop: 0 }}>
        <p className="section__eyebrow">Administration</p>
        <h1>Verwaltung</h1>
        <p>
          {signedIn
            ? "Dieses Konto hat keine Administrationsrechte."
            : "Bitte melden Sie sich mit einem Admin-Konto an."}
        </p>
      </header>
      {signedIn ? null : (
        <p>
          <Link href="/anmelden" className="btn">
            Zur Anmeldung
          </Link>
        </p>
      )}
    </section>
  );
}
