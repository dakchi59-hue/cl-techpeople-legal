import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTraining } from "@/lib/catalog";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const training = await getTraining(slug);
  return { title: training?.title ?? "Schulung" };
}

export default async function TrainingDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const training = await getTraining(slug);
  if (!training) notFound();

  return (
    <>
      <header className="page-hero">
        <p className="section__eyebrow">Schulungen</p>
        <h1>{training.title}</h1>
        <p>{training.summary}</p>
        {training.place || training.event_date ? (
          <p>{[training.place, training.event_date].filter(Boolean).join(" · ")}</p>
        ) : null}
      </header>
      <section className="section" style={{ paddingTop: "1rem" }}>
        <div className="about-panel">
          <p>{training.body || training.summary}</p>
        </div>
      </section>
    </>
  );
}
