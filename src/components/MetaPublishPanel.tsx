"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { WizardSteps } from "@/components/WizardSteps";

export function MetaPublishPanel({ jobId }: { jobId: number }) {
  const [ready, setReady] = useState(false);
  const [screeningConfirmed, setScreeningConfirmed] = useState(false);
  const [publishStatus, setPublishStatus] = useState("PAUSED");
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    void fetch(`/api/jobs/${jobId}/publish`)
      .then((response) => response.json())
      .then((data: { ready?: boolean; screeningConfirmed?: boolean; publishStatus?: string }) => {
        setReady(Boolean(data.ready));
        setScreeningConfirmed(Boolean(data.screeningConfirmed));
        setPublishStatus(data.publishStatus === "ACTIVE" ? "ACTIVE" : "PAUSED");
      });
  }, [jobId]);

  async function send() {
    setError(null);
    setNotice(null);
    const response = await fetch(`/api/jobs/${jobId}/publish`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirmed, publishStatus }),
    });
    const data = (await response.json()) as { error?: string; status?: string };
    if (!response.ok) {
      setError(data.error || "Versand fehlgeschlagen.");
      return;
    }
    setNotice(`Meta-Kampagne für Facebook und Instagram wurde mit Status ${data.status} angelegt.`);
  }

  return (
    <div>
      <WizardSteps current={5} jobId={jobId} screeningConfirmed={screeningConfirmed} />
      <div className="apply-form">
        <p>
          Meta veröffentlicht Facebook und Instagram gemeinsam. TikTok wird nicht gesendet.
          Der Standardstatus ist PAUSED.
        </p>
        {!ready ? (
          <p className="apply-form__hint">
            Meta ist nicht eingerichtet. Zugangsdaten stehen unter{" "}
            <Link href="/verwaltung/plattformen">Plattform-Setup</Link>.
          </p>
        ) : null}
        {!screeningConfirmed ? (
          <p className="apply-form__error">Screening muss bestätigt sein, bevor gesendet werden kann.</p>
        ) : null}
        <label>
          Kampagnenstatus
          <select value={publishStatus} onChange={(e) => setPublishStatus(e.target.value)}>
            <option value="PAUSED">PAUSED</option>
            <option value="ACTIVE">ACTIVE</option>
          </select>
        </label>
        <label className="apply-form__check">
          <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
          <span>Ich bestätige die Veröffentlichung auf Facebook und Instagram.</span>
        </label>
        {error ? <p className="apply-form__error">{error}</p> : null}
        {notice ? <p className="apply-form__success">{notice}</p> : null}
        <button className="btn" type="button" disabled={!confirmed} onClick={() => void send()}>
          Meta-Kampagne senden
        </button>
      </div>
    </div>
  );
}
