import type { Metadata } from "next";
import Link from "next/link";
import { EditableText } from "@/components/EditableText";
import { listProducts } from "@/lib/catalog";

export const metadata: Metadata = { title: "Produkte" };

export default async function ProduktePage() {
  const products = await listProducts();

  return (
    <>
      <header className="page-hero">
        <EditableText k="produkte.eyebrow" as="p" className="section__eyebrow" />
        <EditableText k="produkte.title" as="h1" />
        <EditableText k="produkte.lead" as="p" />
      </header>
      <section className="section" style={{ paddingTop: "1rem" }}>
        {products.length === 0 ? (
          <div className="about-panel">
            <EditableText k="produkte.empty" as="p" />
          </div>
        ) : (
          <div className="jobs">
            {products.map((item) => (
              <Link key={item.id} href={`/produkte/${item.slug}`} className="job">
                <h3>{item.title}</h3>
                <p>{item.summary}</p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
