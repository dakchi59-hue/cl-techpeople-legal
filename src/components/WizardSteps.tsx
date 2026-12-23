import Link from "next/link";

const STEPS = [
  { n: 1, label: "Eckdaten + KI" },
  { n: 2, label: "Anzeige bearbeiten" },
  { n: 3, label: "Social Ads" },
  { n: 4, label: "Screening" },
  { n: 5, label: "Meta Setup" },
];

export function WizardSteps({
  current,
  jobId,
  screeningConfirmed,
}: {
  current: number;
  jobId?: number;
  screeningConfirmed?: boolean;
}) {
  return (
    <ol className="wizard-steps">
      {STEPS.map((step) => {
        const locked = step.n >= 3 && !jobId;
        const metaLocked = step.n === 5 && !screeningConfirmed;
        const href =
          step.n <= 2
            ? jobId
              ? `/verwaltung/stellenanzeige/${jobId}`
              : "/verwaltung/stellenanzeige"
            : step.n === 3
              ? `/verwaltung/stellenanzeige/${jobId}/social`
              : step.n === 4
                ? `/verwaltung/stellenanzeige/${jobId}/screening`
                : `/verwaltung/stellenanzeige/${jobId}/meta`;
        return (
          <li key={step.n} className={step.n === current ? "is-current" : undefined}>
            {locked || metaLocked ? (
              <span>
                {step.n}. {step.label}
                {metaLocked ? " (gesperrt)" : ""}
              </span>
            ) : (
              <Link href={href}>
                {step.n}. {step.label}
              </Link>
            )}
          </li>
        );
      })}
    </ol>
  );
}
