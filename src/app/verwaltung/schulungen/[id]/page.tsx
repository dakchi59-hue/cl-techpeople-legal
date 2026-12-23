import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogAdminEditor } from "@/components/CatalogAdmin";
import { VerwaltungGate } from "@/components/VerwaltungGate";
import { isOwner } from "@/lib/admin";
import { getTrainingById } from "@/lib/catalog";
import { getSessionUser } from "@/lib/session";

type PageProps = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "Schulung bearbeiten" };

export default async function AdminTrainingDetailPage({ params }: PageProps) {
  const [owner, user] = await Promise.all([isOwner(), getSessionUser()]);
  if (!owner) return <VerwaltungGate signedIn={Boolean(user)} />;
  const { id } = await params;
  const training = await getTrainingById(Number(id));
  if (!training) notFound();
  return (
    <section className="section">
      <header className="page-hero" style={{ marginTop: 0 }}>
        <p className="section__eyebrow">Administration</p>
        <h1>{training.title}</h1>
        <p>Schulung bearbeiten oder löschen.</p>
      </header>
      <CatalogAdminEditor kind="trainings" item={training} />
    </section>
  );
}
