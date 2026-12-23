"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useOwnerMode } from "@/components/OwnerMode";
import { navItems } from "@/lib/nav";

const adminNav = {
  href: "/verwaltung",
  label: "Verwaltung",
  children: [
    { href: "/verwaltung/stellenanzeige", label: "Neue Stellenanzeige" },
    { href: "/verwaltung/bewerbungen", label: "Bewerbungen" },
    { href: "/verwaltung/admins/neu", label: "Neuer Admin anlegen" },
    { href: "/verwaltung/schulungen", label: "Schulungen" },
    { href: "/verwaltung/produkte", label: "Produkte" },
    { href: "/verwaltung/plattformen", label: "Plattform-Setup" },
  ],
};

export function SiteHeader({
  signedIn,
  isAdmin,
}: {
  signedIn: boolean;
  isAdmin: boolean;
}) {
  const pathname = usePathname();
  const { content } = useOwnerMode();
  const [open, setOpen] = useState(false);
  const [openSubs, setOpenSubs] = useState<string[]>([]);

  function toggleSub(href: string) {
    setOpenSubs((current) =>
      current.includes(href)
        ? current.filter((item) => item !== href)
        : [...current, href],
    );
  }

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
          onClick={() => setOpen((value) => !value)}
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
          {navItems.map((item) => {
            const label = content[item.labelKey] ?? item.defaultLabel;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            const subOpen = openSubs.includes(item.href);
            return (
              <div
                key={item.href}
                className={`nav-item ${item.children ? "has-sub" : ""}`}
              >
                <div className="nav-item__row">
                  <Link
                    href={item.href}
                    className={active ? "is-active" : undefined}
                    onClick={() => setOpen(false)}
                  >
                    {label}
                  </Link>
                  {item.children ? (
                    <button
                      type="button"
                      className="nav-sub-toggle"
                      aria-expanded={subOpen}
                      onClick={() => toggleSub(item.href)}
                    >
                      <span className="sr-only">Untermenü {label}</span>
                      ▾
                    </button>
                  ) : null}
                </div>
                {item.children ? (
                  <div className={`nav-sub ${subOpen ? "is-open" : ""}`}>
                    {item.children.map((child) => (
                      <Link
                        key={child.href}
                        href={child.href}
                        onClick={() => setOpen(false)}
                      >
                        {content[child.labelKey] ?? child.defaultLabel}
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
          {isAdmin ? (
            <div className={`nav-item has-sub`}>
              <div className="nav-item__row">
                <Link
                  href={adminNav.href}
                  className={pathname === adminNav.href || pathname.startsWith(`${adminNav.href}/`) ? "is-active" : undefined}
                  onClick={() => setOpen(false)}
                >
                  {adminNav.label}
                </Link>
                <button
                  type="button"
                  className="nav-sub-toggle"
                  aria-expanded={openSubs.includes(adminNav.href)}
                  onClick={() => toggleSub(adminNav.href)}
                >
                  <span className="sr-only">Untermenü {adminNav.label}</span>
                  ▾
                </button>
              </div>
              <div className={`nav-sub ${openSubs.includes(adminNav.href) ? "is-open" : ""}`}>
                {adminNav.children.map((child) => (
                  <Link key={child.href} href={child.href} onClick={() => setOpen(false)}>
                    {child.label}
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
          {signedIn ? (
            <Link href="/profil" onClick={() => setOpen(false)}>
              Mein Profil
            </Link>
          ) : (
            <>
              <Link href="/anmelden" onClick={() => setOpen(false)}>
                Anmelden
              </Link>
              <Link href="/registrieren" onClick={() => setOpen(false)}>
                Registrieren
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
