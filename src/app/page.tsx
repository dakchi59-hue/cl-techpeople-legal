import Link from "next/link";
import { EditableText } from "@/components/EditableText";
import { HeroCarousel } from "@/components/HeroCarousel";

export default function HomePage() {
  return (
    <>
      <section className="intro-band">
        <div className="intro-band__inner">
          <EditableText k="home.intro.eyebrow" as="p" className="section__eyebrow" />
          <EditableText k="home.intro.title" as="h1" className="intro-band__title" />
          <EditableText k="home.intro.lead" as="p" className="intro-band__lead" />
          <EditableText k="home.intro.body" as="p" className="intro-band__body" />
        </div>
      </section>

      <HeroCarousel />

      <section className="section">
        <EditableText k="home.about.eyebrow" as="p" className="section__eyebrow" />
        <EditableText k="home.about.title" as="h2" className="section__title" />
        <div className="about-panel">
          <EditableText k="home.about.p1" as="p" />
          <EditableText k="home.about.p2" as="p" />
          <EditableText k="home.about.p3" as="p" />
        </div>
      </section>

      <section className="cta-band" aria-label="Karriere">
        <div>
          <h2>Werden Sie Teil von CL Technology GmbH</h2>
          <p>
            Bewerben Sie sich auf offene Positionen direkt online.
          </p>
        </div>
        <Link href="/karriere#bewerben" className="btn">
          Zur Karriere-Seite
        </Link>
      </section>
    </>
  );
}
