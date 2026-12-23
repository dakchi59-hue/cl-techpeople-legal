import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogAdminEditor } from "@/components/CatalogAdmin";
import { VerwaltungGate } from "@/components/VerwaltungGate";
import { isOwner } from "@/lib/admin";
import { getProductById } from "@/lib/catalog";
import { getSessionUser } from "@/lib/session";

type PageProps = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "Produkt bearbeiten" };

export default async function AdminProductDetailPage({ params }: PageProps) {
  const [owner, user] = await Promise.all([isOwner(), getSessionUser()]);
  if (!owner) return <VerwaltungGate signedIn={Boolean(user)} />;
  const { id } = await params;
  const product = await getProductById(Number(id));
  if (!product) notFound();
  return (
    <section className="section">
      <header className="page-hero" style={{ marginTop: 0 }}>
        <p className="section__eyebrow">Administration</p>
        <h1>{product.title}</h1>
        <p>Produkt bearbeiten oder löschen.</p>
      </header>
      <CatalogAdminEditor kind="products" item={product} />
    </section>
  );
}
