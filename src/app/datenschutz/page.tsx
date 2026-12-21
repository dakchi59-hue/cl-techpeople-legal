import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Datenschutz",
  description:
    "Datenschutzerklärung von CL Technology GmbH zu Website und Bewerbungsprozessen.",
};

export default function DatenschutzPage() {
  return (
    <article className="legal">
      <p className="section__eyebrow">Rechtliches</p>
      <h1>Datenschutzerklärung</h1>
      <p>
        CL Technology GmbH verarbeitet personenbezogene Daten im Rahmen dieser Website
        und insbesondere im Bewerbungsprozess. Bewerbungsdaten (Name, Kontakt,
        Motivationsschreiben und optionale Angaben) werden ausschließlich zur
        Bearbeitung Ihrer Bewerbung gespeichert und nicht an Dritte verkauft.
      </p>
      <p>
        Rechtsgrundlage der Verarbeitung ist Art. 6 Abs. 1 lit. b DSGVO
        (vorvertragliche Maßnahmen) sowie Ihre Einwilligung im
        Bewerbungsformular. Kontaktdaten und vollständige Angaben zum
        Verantwortlichen werden ergänzt, sobald die Firmendaten final vorliegen.
      </p>
      <p>
        Bei Fragen zum Datenschutz oder zur Löschung Ihrer Bewerbungsdaten
        erreichen Sie uns über{" "}
        <a href="mailto:karriere@cl-technology.de">karriere@cl-technology.de</a>
        .
      </p>
    </article>
  );
}
