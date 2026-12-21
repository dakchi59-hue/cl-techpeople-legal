export type FocusArea = {
  id: string;
  title: string;
  headline: string;
  support: string;
  visual: "software" | "testing" | "solutions";
};

export const focusAreas: FocusArea[] = [
  {
    id: "qualitaet",
    title: "Softwarequalität",
    headline: "Zuverlässige Software durch gezielte Qualitätssicherung",
    support:
      "Wir planen, führen und optimieren Testprozesse, damit Software zuverlässig und qualitativ hochwertig bleibt.",
    visual: "testing",
  },
  {
    id: "agil",
    title: "Agile Transformation",
    headline: "Von klassischen zu agilen Arbeitsweisen",
    support:
      "Wir begleiten Unternehmen und Teams bei der Umstellung auf agile Methoden, Prozesse und Strukturen.",
    visual: "solutions",
  },
  {
    id: "loesungen",
    title: "Entwicklung von IT-Lösungen",
    headline: "Individuelle Software für Ihre Anforderungen",
    support:
      "Wir konzipieren und entwickeln maßgeschneiderte IT-Lösungen für unterschiedliche geschäftliche Anforderungen.",
    visual: "software",
  },
];
