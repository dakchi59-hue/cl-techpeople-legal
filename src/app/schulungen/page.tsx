import type { Metadata } from "next";
import Link from "next/link";
import { EditableText } from "@/components/EditableText";
import { listTrainings } from "@/lib/catalog";

export const metadata: Metadata = { title: "Schulungen" };

export default async function SchulungenPage() {
  const trainings = await listTrainings();

  return (
    <>
      <header className="page-hero">
        <EditableText k="schulungen.eyebrow" as="p" className="section__eyebrow" />
        <EditableText k="schulungen.title" as="h1" />
        <EditableText k="schulungen.lead" as="p" />
      </header>
      <section className="section" style={{ paddingTop: "1rem" }}>
        <div className="about-panel">
          <EditableText k="schulungen.body" as="p" />
        </div>
        <div className="jobs">
          {trainings.map((item) => (
            <Link key={item.id} href={`/schulungen/${item.slug}`} className="job">
              <h3>{item.title}</h3>
              <p>{item.summary}</p>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
