import Link from "next/link";
import { HeroCarousel } from "@/components/HeroCarousel";
import { focusAreas } from "@/lib/focus-areas";

export default function HomePage() {
  return (
    <>
      <HeroCarousel />

      <section id="leistungen" className="section">
        <p className="section__eyebrow">Leistungen</p>
        <h2 className="section__title">Drei Schwerpunkte. Ein Anspruch.</h2>
        <p className="section__lead">
          CL Technology begleitet Unternehmen entlang der gesamten digitalen
          Wertschöpfung — mit klarer Technik, messbarer Qualität und Lösungen,
          die im Alltag bestehen.
        </p>
        <div className="focus-list">
          {focusAreas.map((area, index) => (
            <article key={area.id} className="focus-row">
              <div className="focus-row__index">
                {String(index + 1).padStart(2, "0")}
              </div>
              <div>
                <h3>{area.title}</h3>
                <p>{area.support}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="unternehmen" className="section" style={{ paddingTop: 0 }}>
        <p className="section__eyebrow">Unternehmen</p>
        <h2 className="section__title">Verlässliche IT für den deutschen Markt</h2>
        <div className="about-panel">
          <p>
            Als CL Technology verbinden wir Engineering, Qualitätssicherung und
            Beratung. Wir arbeiten ergebnisorientiert, sprechen klar und liefern
            Systeme, die Teams langfristig tragen — nicht nur Demos für den
            Moment.
          </p>
        </div>
      </section>

      <section className="cta-band" aria-label="Karriere">
        <div>
          <h2>Mit uns bauen. Mit uns testen. Mit uns lösen.</h2>
          <p>
            Offene Positionen in Softwareentwicklung, Testing und IT-Lösungen —
            bewerben Sie sich direkt online.
          </p>
        </div>
        <Link href="/karriere#bewerben" className="btn">
          Zur Karriere-Seite
        </Link>
      </section>
    </>
  );
}
