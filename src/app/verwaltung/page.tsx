import type { Metadata } from "next";
import { CatalogEditor } from "@/components/CatalogEditor";
import { VerwaltungGate } from "@/components/VerwaltungGate";
import { adminSecret, isOwner } from "@/lib/admin";
import { listProducts, listTrainings } from "@/lib/catalog";

export const metadata: Metadata = { title: "Verwaltung" };

export default async function VerwaltungPage() {
  const owner = await isOwner();

  if (!owner) {
    return <VerwaltungGate secretConfigured={adminSecret() !== ""} />;
  }

  const [trainings, products] = await Promise.all([
    listTrainings(),
    listProducts(),
  ]);

  return (
    <>
      <header className="page-hero">
        <p className="section__eyebrow">Inhaberbereich</p>
        <h1>Verwaltung</h1>
        <p>
          Schulungen und Produkte anlegen, ändern oder löschen. Seitentexte
          bearbeiten Sie über „Texte bearbeiten“ in der Leiste.
        </p>
      </header>
      <section className="section" style={{ paddingTop: "1rem" }}>
        <h2 className="section__title">Schulungen</h2>
        <CatalogEditor kind="trainings" items={trainings} />
      </section>
      <section className="section" style={{ paddingTop: 0 }}>
        <h2 className="section__title">Produkte</h2>
        <CatalogEditor kind="products" items={products} />
      </section>
    </>
  );
}
