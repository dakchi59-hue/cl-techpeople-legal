export type Job = {
  id: string;
  title: string;
  location: string;
  type: string;
  focus: "Softwareentwicklung" | "Testing" | "IT-Lösungen";
  summary: string;
  requirements: string[];
};

export const jobs: Job[] = [
  {
    id: "senior-fullstack",
    title: "Senior Fullstack Entwickler:in",
    location: "Deutschland · Hybrid",
    type: "Vollzeit",
    focus: "Softwareentwicklung",
    summary:
      "Sie gestalten moderne Web- und Unternehmensanwendungen – von Architektur bis Auslieferung.",
    requirements: [
      "Mehrjährige Erfahrung mit TypeScript und modernen Frontend-Frameworks",
      "Sicherer Umgang mit APIs, Datenbanken und CI/CD",
      "Qualitätsbewusstsein und klare Kommunikation auf Deutsch",
    ],
  },
  {
    id: "qa-engineer",
    title: "QA Engineer / Testautomatisierung",
    location: "Deutschland · Remote möglich",
    type: "Vollzeit",
    focus: "Testing",
    summary:
      "Sie sichern Produktqualität mit durchdachter Teststrategie und automatisierten Prüfungen.",
    requirements: [
      "Erfahrung mit Testautomatisierung (z. B. Playwright, Cypress oder vergleichbar)",
      "Kenntnisse in API- und Integrationstests",
      "Strukturierte Dokumentation und Bug-Reporting",
    ],
  },
  {
    id: "it-consultant",
    title: "IT-Consultant / Lösungsarchitekt:in",
    location: "Deutschland · Vor Ort & Remote",
    type: "Vollzeit",
    focus: "IT-Lösungen",
    summary:
      "Sie beraten Kunden, analysieren Anforderungen und übersetzen sie in belastbare IT-Lösungen.",
    requirements: [
      "Erfahrung in IT-Beratung oder Lösungsarchitektur",
      "Verständnis für Cloud-, Integrations- und Sicherheitsaspekte",
      "Kundenorientierte Kommunikation und Projektverantwortung",
    ],
  },
];

export function getJob(id: string): Job | undefined {
  return jobs.find((job) => job.id === id);
}
