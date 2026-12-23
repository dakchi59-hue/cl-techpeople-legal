export type Service = {
  title: string;
  description: string;
};

export const services: Service[] = [
  {
    title: "Entwicklung individueller Softwarelösungen",
    description:
      "Konzeption und Entwicklung maßgeschneiderter Software für unterschiedliche geschäftliche Anforderungen.",
  },
  {
    title: "Webentwicklung",
    description:
      "Entwicklung moderner, benutzerfreundlicher und leistungsfähiger Webseiten und Webanwendungen.",
  },
  {
    title: "App-Entwicklung",
    description:
      "Entwicklung individueller mobiler Anwendungen für Smartphones und Tablets.",
  },
  {
    title: "Softwaretesting und Qualitätssicherung",
    description:
      "Planung, Durchführung und Optimierung von Testprozessen zur Sicherstellung einer zuverlässigen und qualitativ hochwertigen Software.",
  },
  {
    title: "Agile Transformation",
    description:
      "Begleitung von Unternehmen und Teams bei der Umstellung klassischer Arbeitsweisen auf agile Methoden, Prozesse und Strukturen.",
  },
  {
    title: "Einführung agiler Arbeitsmodelle",
    description:
      "Unterstützung bei der praktischen Implementierung agiler Prinzipien und Arbeitsweisen im Unternehmensalltag.",
  },
  {
    title: "Scrum-Schulungen",
    description:
      "Praxisnahe Vermittlung der Scrum-Grundlagen, Rollen, Ereignisse und Artefakte.",
  },
  {
    title: "Vorbereitung auf Scrum-Zertifizierungsprüfungen",
    description:
      "Strukturierte und zielgerichtete Vorbereitung auf die jeweiligen Prüfungsinhalte.",
  },
  {
    title: "Schulungen im Bereich Softwaretesting",
    description:
      "Vermittlung von Grundlagen, Methoden und Best Practices für professionelles Softwaretesting.",
  },
];

export const companyValues = [
  "Individuelle Beratung",
  "Praxisnahe Umsetzung",
  "Verständliche Wissensvermittlung",
  "Nachhaltige Lösungen",
] as const;
