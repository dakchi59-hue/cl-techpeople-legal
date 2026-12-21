import type { Metadata } from "next";
import Link from "next/link";
import { ServicePage } from "@/components/ServicePage";

export const metadata: Metadata = {
  title: "Development individueller IT Lösungen",
};

export default function ItPage() {
  return (
    <>
      <ServicePage prefix="it" />
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="jobs">
          <Link href="/it-loesungen/software" className="job">
            <h3>individueller Softwarelösungen</h3>
            <p>Konzeption und Entwicklung maßgeschneiderter Software.</p>
          </Link>
          <Link href="/it-loesungen/web" className="job">
            <h3>Webseiten und Webanwendungen</h3>
            <p>Moderne, benutzerfreundliche und leistungsfähige Weblösungen.</p>
          </Link>
          <Link href="/it-loesungen/apps" className="job">
            <h3>mobiler Apps</h3>
            <p>Individuelle mobile Anwendungen für Smartphones und Tablets.</p>
          </Link>
        </div>
      </section>
    </>
  );
}
