export type NavChild = {
  href: string;
  labelKey: string;
  defaultLabel: string;
};

export type NavItem = {
  href: string;
  labelKey: string;
  defaultLabel: string;
  children?: NavChild[];
};

export const navItems: NavItem[] = [
  {
    href: "/agile-transformation",
    labelKey: "nav.agile",
    defaultLabel: "Agile Transformation",
  },
  {
    href: "/software-test",
    labelKey: "nav.test",
    defaultLabel: "Software Test",
  },
  {
    href: "/it-loesungen",
    labelKey: "nav.it",
    defaultLabel: "Development individueller IT Lösungen",
    children: [
      {
        href: "/it-loesungen/software",
        labelKey: "nav.it.software",
        defaultLabel: "individueller Softwarelösungen",
      },
      {
        href: "/it-loesungen/web",
        labelKey: "nav.it.web",
        defaultLabel: "Webseiten und Webanwendungen",
      },
      {
        href: "/it-loesungen/apps",
        labelKey: "nav.it.apps",
        defaultLabel: "mobiler Apps",
      },
    ],
  },
  {
    href: "/schulungen",
    labelKey: "nav.schulungen",
    defaultLabel: "Schulungen",
    children: [
      {
        href: "/schulungen/scrum",
        labelKey: "nav.schulungen.scrum",
        defaultLabel:
          "Scrum-Schulungen – Praxisnahe Vermittlung der Scrum-Grundlagen, Rollen, Ereignisse und Artefakte.",
      },
      {
        href: "/schulungen/zertifizierung",
        labelKey: "nav.schulungen.zertifizierung",
        defaultLabel:
          "Vorbereitung auf Scrum-Zertifizierungsprüfungen – Strukturierte und zielgerichtete Vorbereitung auf die jeweiligen Prüfungsinhalte.",
      },
      {
        href: "/schulungen/softwaretesting",
        labelKey: "nav.schulungen.testing",
        defaultLabel:
          "Schulungen im Bereich Softwaretesting – Vermittlung von Grundlagen, Methoden und Best Practices für professionelles Softwaretesting.",
      },
    ],
  },
  {
    href: "/produkte",
    labelKey: "nav.produkte",
    defaultLabel: "Produkte",
  },
  {
    href: "/kontakt",
    labelKey: "nav.kontakt",
    defaultLabel: "Kontakt",
  },
  {
    href: "/karriere",
    labelKey: "nav.karriere",
    defaultLabel: "Karriere",
  },
];
