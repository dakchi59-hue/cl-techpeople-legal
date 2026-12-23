import type { Metadata } from "next";
import Link from "next/link";
import { AGILE_CONTACT_HREF, agileCopy } from "@/lib/agile-copy";

export const metadata: Metadata = { title: "Agile Transformation" };

export default function AgilePage() {
  return (
    <>
      <header className="page-hero">
        <h1>{agileCopy.title}</h1>
        <div className="agile-hero-copy">
          {agileCopy.intro.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </header>
      <section className="section agile-page" style={{ paddingTop: "1.5rem" }}>
        <h2>{agileCopy.challengesTitle}</h2>
        <div className="agile-page__list">
          {agileCopy.challenges.map((item) => (
            <article key={item.title}>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </article>
          ))}
        </div>

        <h2>{agileCopy.approachTitle}</h2>
        <p>{agileCopy.approachLead}</p>
        <div className="agile-page__list">
          {agileCopy.steps.map((item) => (
            <article key={item.title}>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </article>
          ))}
        </div>

        <h2>{agileCopy.whyTitle}</h2>
        <div className="agile-page__list">
          {agileCopy.reasons.map((item) => (
            <article key={item.title}>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </article>
          ))}
        </div>

        <div className="agile-page__close">
          <h2>{agileCopy.closeTitle}</h2>
          <p>{agileCopy.closeLead}</p>
          <p>
            <Link className="btn" href={AGILE_CONTACT_HREF}>
              {agileCopy.button}
            </Link>
          </p>
          <p>{agileCopy.closeNote}</p>
        </div>
      </section>
    </>
  );
}
