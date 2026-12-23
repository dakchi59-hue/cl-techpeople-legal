import type { Metadata } from "next";
import { CatalogAdminList, CatalogCreateForm } from "@/components/CatalogAdmin";
import { VerwaltungGate } from "@/components/VerwaltungGate";
import { isOwner } from "@/lib/admin";
import { listProducts } from "@/lib/catalog";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = { title: "Produkte verwalten" };

export default async function AdminProductsPage() {
  const [owner, user] = await Promise.all([isOwner(), getSessionUser()]);
  if (!owner) return <VerwaltungGate signedIn={Boolean(user)} />;
  const products = await listProducts();
  return (
    <section className="section">
      <header className="page-hero" style={{ marginTop: 0 }}>
        <p className="section__eyebrow">Administration</p>
        <h1>Produkte</h1>
        <p>Neues Produkt anlegen. In der Liste stehen Name und Kurzbeschreibung.</p>
      </header>
      <CatalogCreateForm kind="products" />
      <h2 className="section__title">Alle Produkte</h2>
      <CatalogAdminList kind="products" items={products} />
    </section>
  );
}
