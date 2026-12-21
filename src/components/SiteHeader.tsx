"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const links = [
  { href: "/#leistungen", label: "Leistungen" },
  { href: "/#unternehmen", label: "Unternehmen" },
  { href: "/karriere", label: "Karriere" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link href="/" className="brand-mark" onClick={() => setOpen(false)}>
          <span className="brand-mark__sigil" aria-hidden="true">
            CL
          </span>
          <span className="brand-mark__name">CL Technology GmbH</span>
        </Link>

        <button
          type="button"
          className="nav-toggle"
          aria-expanded={open}
          aria-controls="site-nav"
          onClick={() => setOpen((v) => !v)}
        >
          <span className="sr-only">Menü</span>
          <span aria-hidden="true" />
          <span aria-hidden="true" />
        </button>

        <nav
          id="site-nav"
          className={`site-nav ${open ? "is-open" : ""}`}
          aria-label="Hauptnavigation"
        >
          {links.map((link) => {
            const active =
              link.href === "/karriere" && pathname.startsWith("/karriere");
            return (
              <Link
                key={link.href}
                href={link.href}
                className={active ? "is-active" : undefined}
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            );
          })}
          <Link
            href="/karriere#bewerben"
            className="btn btn--small"
            onClick={() => setOpen(false)}
          >
            Bewerben
          </Link>
        </nav>
      </div>
    </header>
  );
}
