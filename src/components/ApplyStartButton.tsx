"use client";

import { applicationPath } from "@/lib/apply-return";

export function ApplyStartButton({ jobId, signedIn }: { jobId: number; signedIn: boolean }) {
  function onClick() {
    const next = applicationPath(jobId);
    window.location.href = signedIn ? next : `/anmelden?weiter=${encodeURIComponent(next)}`;
  }

  return (
    <button className="btn" type="button" onClick={onClick}>
      Jetzt bewerben
    </button>
  );
}
