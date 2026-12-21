"use client";

import Link from "next/link";
import { EditableText } from "@/components/EditableText";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div>
          <p className="site-footer__brand">CL Technology GmbH</p>
          <EditableText k="footer.tag" as="p" className="site-footer__tag" />
        </div>
        <div className="site-footer__links">
          <Link href="/karriere">Karriere</Link>
          <Link href="/datenschutz">Datenschutz</Link>
          <Link href="/verwaltung">Verwaltung</Link>
          <a href="mailto:karriere@cl-technology.de">Kontakt</a>
        </div>
      </div>
      <p className="site-footer__copy">
        © 2026 CL Technology GmbH. Alle Rechte vorbehalten.
      </p>
    </footer>
  );
}
