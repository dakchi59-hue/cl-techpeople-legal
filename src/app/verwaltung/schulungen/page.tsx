import type { Metadata } from "next";
import { CatalogAdminList, CatalogCreateForm } from "@/components/CatalogAdmin";
import { VerwaltungGate } from "@/components/VerwaltungGate";
import { isOwner } from "@/lib/admin";
import { listTrainings } from "@/lib/catalog";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = { title: "Schulungen verwalten" };

export default async function AdminTrainingsPage() {
  const [owner, user] = await Promise.all([isOwner(), getSessionUser()]);
  if (!owner) return <VerwaltungGate signedIn={Boolean(user)} />;
  const trainings = await listTrainings();
  return (
    <section className="section">
      <header className="page-hero" style={{ marginTop: 0 }}>
        <p className="section__eyebrow">Administration</p>
        <h1>Schulungen</h1>
        <p>Neue Schulung anlegen. In der Liste stehen Name, Kurzbeschreibung, Ort und Datum.</p>
      </header>
      <CatalogCreateForm kind="trainings" />
      <h2 className="section__title">Alle Schulungen</h2>
      <CatalogAdminList kind="trainings" items={trainings} />
    </section>
  );
}
