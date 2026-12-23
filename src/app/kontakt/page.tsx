import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";
import { EditableText } from "@/components/EditableText";
import { AGILE_CONTACT_PREFILL } from "@/lib/agile-copy";

export const metadata: Metadata = {
  title: "Kontakt",
  description: "Kontaktformular von CL Technology GmbH.",
};

type PageProps = { searchParams: Promise<{ anliegen?: string }> };

export default async function KontaktPage({ searchParams }: PageProps) {
  const anliegen = (await searchParams).anliegen?.trim() ?? "";
  const initialMessage = anliegen === "agile-transformation" ? AGILE_CONTACT_PREFILL : "";

  return (
    <>
      <header className="page-hero">
        <EditableText k="kontakt.eyebrow" as="p" className="section__eyebrow" />
        <EditableText k="kontakt.title" as="h1" />
        <EditableText k="kontakt.lead" as="p" />
      </header>
      <section className="section" style={{ paddingTop: "1rem" }}>
        <div className="apply-shell">
          <h2>Nachricht senden</h2>
          <p>
            Schreiben Sie uns Ihr Anliegen. Pflichtfelder sind Name, E-Mail und
            Nachricht. Die Telefonnummer ist optional.
          </p>
          <ContactForm key={initialMessage} initialMessage={initialMessage} />
        </div>
      </section>
    </>
  );
}
