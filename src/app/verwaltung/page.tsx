import type { Metadata } from "next";
import Link from "next/link";
import { CatalogEditor } from "@/components/CatalogEditor";
import { CreateAdminForm } from "@/components/CreateAdminForm";
import { JobEditor } from "@/components/JobEditor";
import { VerwaltungGate } from "@/components/VerwaltungGate";
import { isOwner } from "@/lib/admin";
import { listProducts, listTrainings } from "@/lib/catalog";
import { listJobAds } from "@/lib/jobs-db";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = { title: "Verwaltung" };

export default async function VerwaltungPage() {
  const [owner, user, jobs] = await Promise.all([
    isOwner(),
    getSessionUser(),
    listJobAds(),
  ]);

  if (!owner) {
    return <VerwaltungGate signedIn={Boolean(user)} />;
  }

  const [trainings, products] = await Promise.all([listTrainings(), listProducts()]);

  return (
    <>
      <header className="page-hero">
        <p className="section__eyebrow">Administration</p>
        <h1>Verwaltung</h1>
        <p>
          Schulungen, Produkte und Stellenanzeigen anlegen, ändern oder löschen.
          Seitentexte bearbeiten Sie über „Texte bearbeiten“ in der Leiste.
        </p>
        <p>
          <Link href="/verwaltung/mail">E-Mail-Einstellungen</Link>
        </p>
      </header>
      <section className="section" style={{ paddingTop: "1rem" }}>
        <h2 className="section__title">Stellenanzeigen</h2>
        <JobEditor items={jobs} />
      </section>
      <section className="section" style={{ paddingTop: 0 }}>
        <h2 className="section__title">Admins</h2>
        <CreateAdminForm />
      </section>
      <section className="section" style={{ paddingTop: 0 }}>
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
