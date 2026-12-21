import Link from "next/link";
import { HeroCarousel } from "@/components/HeroCarousel";
import { companyValues, services } from "@/lib/services";

export default function HomePage() {
  return (
    <>
      <HeroCarousel />

      <section id="leistungen" className="section">
        <p className="section__eyebrow">Leistungen</p>
        <h2 className="section__title">
          Praxisorientierte Dienstleistungen auf Basis von 24 Jahren Berufserfahrung
        </h2>
        <p className="section__lead">
          CL Technology GmbH unterstützt Unternehmen bei der Verbesserung ihrer
          Softwarequalität, der Entwicklung individueller IT-Lösungen sowie bei
          der erfolgreichen Transformation von klassischen zu agilen
          Arbeitsweisen.
        </p>
        <div className="focus-list">
          {services.map((service, index) => (
            <article key={service.title} className="focus-row">
              <div className="focus-row__index">
                {String(index + 1).padStart(2, "0")}
              </div>
              <div>
                <h3>{service.title}</h3>
                <p>{service.description}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="unternehmen" className="section" style={{ paddingTop: 0 }}>
        <p className="section__eyebrow">Unternehmen</p>
        <h2 className="section__title">CL Technology GmbH</h2>
        <div className="about-panel">
          <p>
            Schwerpunkt: Softwarequalität, agile Transformation und Entwicklung
            von IT-Lösungen.
          </p>
          <p>
            Auf Grundlage von 24 Jahren Berufserfahrung bieten wir
            praxisorientierte Dienstleistungen in den genannten Bereichen an. Wir
            verbinden langjährige praktische Erfahrung, fundiertes technisches
            Know-how und agile Methodenkompetenz.
          </p>
          <p>
            Unser Ziel ist es, Unternehmen bei der Entwicklung leistungsfähiger
            IT-Lösungen zu unterstützen, die Softwarequalität nachhaltig zu
            verbessern und agile Arbeitsweisen erfolgreich in der Organisation
            zu verankern.
          </p>
          <p>
            Dabei legen wir besonderen Wert auf individuelle Beratung,
            praxisnahe Umsetzung, verständliche Wissensvermittlung und
            nachhaltige Lösungen.
          </p>
          <ul className="value-list">
            {companyValues.map((value) => (
              <li key={value}>{value}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="cta-band" aria-label="Karriere">
        <div>
          <h2>Werden Sie Teil von CL Technology GmbH</h2>
          <p>
            Offene Positionen in Softwarequalität, agiler Transformation und der
            Entwicklung von IT-Lösungen — bewerben Sie sich direkt online.
          </p>
        </div>
        <Link href="/karriere#bewerben" className="btn">
          Zur Karriere-Seite
        </Link>
      </section>
    </>
  );
}
