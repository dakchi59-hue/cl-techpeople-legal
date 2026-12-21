export type Job = {
  id: string;
  title: string;
  location: string;
  type: string;
  focus:
    | "Softwarequalität"
    | "Agile Transformation"
    | "Entwicklung von IT-Lösungen";
  summary: string;
  requirements: string[];
};

export const jobs: Job[] = [
  {
    id: "softwareentwicklung",
    title: "Softwareentwickler:in – individuelle IT-Lösungen",
    location: "Deutschland · Hybrid",
    type: "Vollzeit",
    focus: "Entwicklung von IT-Lösungen",
    summary:
      "Sie konzipieren und entwickeln maßgeschneiderte Software sowie moderne Web- und mobile Anwendungen.",
    requirements: [
      "Erfahrung in der Entwicklung individueller Softwarelösungen",
      "Kenntnisse in Webentwicklung oder App-Entwicklung",
      "Klare Kommunikation auf Deutsch",
    ],
  },
  {
    id: "softwaretesting",
    title: "Softwaretester:in / Qualitätssicherung",
    location: "Deutschland · Remote möglich",
    type: "Vollzeit",
    focus: "Softwarequalität",
    summary:
      "Sie planen, führen und optimieren Testprozesse zur Sicherung zuverlässiger Software.",
    requirements: [
      "Erfahrung im Softwaretesting und in der Qualitätssicherung",
      "Strukturierte Dokumentation von Testprozessen",
      "Interesse an Schulungen zu Grundlagen und Best Practices im Testing",
    ],
  },
  {
    id: "agile-transformation",
    title: "Agile Coach / Scrum-Trainer:in",
    location: "Deutschland · Vor Ort & Remote",
    type: "Vollzeit",
    focus: "Agile Transformation",
    summary:
      "Sie begleiten Teams bei der agilen Transformation, der Einführung agiler Arbeitsmodelle und bei Scrum-Schulungen.",
    requirements: [
      "Erfahrung mit agilen Methoden, Prozessen und Scrum",
      "Fähigkeit, Wissen verständlich und praxisnah zu vermitteln",
      "Erfahrung in der Begleitung von Teams bei der Umstellung auf agile Arbeitsweisen",
    ],
  },
];

export function getJob(id: string): Job | undefined {
  return jobs.find((job) => job.id === id);
}
