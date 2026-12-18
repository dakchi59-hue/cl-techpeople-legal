export type FocusArea = {
  id: string;
  title: string;
  headline: string;
  support: string;
  visual: "software" | "testing" | "solutions";
};

export const focusAreas: FocusArea[] = [
  {
    id: "software",
    title: "Softwareentwicklung",
    headline: "Software, die Unternehmen voranbringt",
    support:
      "Wir entwickeln robuste Anwendungen – von der Idee bis zum produktiven Betrieb.",
    visual: "software",
  },
  {
    id: "testing",
    title: "Testing",
    headline: "Qualität, die man messen kann",
    support:
      "Wir sichern Releases mit klaren Teststrategien und belastbarer Automatisierung.",
    visual: "testing",
  },
  {
    id: "solutions",
    title: "IT-Lösungen",
    headline: "Technik, die zum Geschäft passt",
    support:
      "Wir verbinden Systeme, Prozesse und Menschen zu nachhaltigen IT-Lösungen.",
    visual: "solutions",
  },
];
