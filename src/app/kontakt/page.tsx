import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";
import { EditableText } from "@/components/EditableText";

export const metadata: Metadata = {
  title: "Kontakt",
  description: "Kontaktformular von CL Technology GmbH.",
};

export default function KontaktPage() {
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
          <ContactForm />
        </div>
      </section>
    </>
  );
}
