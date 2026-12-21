import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div>
          <p className="site-footer__brand">CL Technology GmbH</p>
          <p className="site-footer__tag">
            Softwarequalität · Agile Transformation · Entwicklung von IT-Lösungen
          </p>
        </div>
        <div className="site-footer__links">
          <Link href="/karriere">Karriere</Link>
          <Link href="/datenschutz">Datenschutz</Link>
          <a href="mailto:karriere@cl-technology.de">Kontakt</a>
        </div>
      </div>
      <p className="site-footer__copy">
        © 2026 CL Technology GmbH. Alle Rechte vorbehalten.
      </p>
    </footer>
  );
}
