"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { WizardSteps } from "@/components/WizardSteps";

type Draft = {
  brand_mode: string;
  tone: string;
  hint: string;
  meta_primary: string;
  meta_headline: string;
  meta_cta: string;
  tiktok_hook: string;
  tiktok_script: string;
  tiktok_caption: string;
  tiktok_hashtags: string;
};

type MediaItem = { id: number; kind: string; filename: string; mime?: string };

function imageLabel(filename: string): string {
  const match = /^motiv-(\d+)\.(svg|jpe?g|png|webp)$/i.exec(filename);
  if (match) return `Motiv ${match[1]}`;
  return filename;
}

const emptyDraft: Draft = {
  brand_mode: "org",
  tone: "professional",
  hint: "",
  meta_primary: "",
  meta_headline: "",
  meta_cta: "Mehr dazu",
  tiktok_hook: "",
  tiktok_script: "",
  tiktok_caption: "",
  tiktok_hashtags: "",
};

export function SocialAdsPanel({ jobId }: { jobId: number }) {
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [aiConfigured, setAiConfigured] = useState(true);
  const [platforms, setPlatforms] = useState("all");
  const [instruction, setInstruction] = useState("");
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [imageHint, setImageHint] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void fetch(`/api/jobs/${jobId}/ads`)
      .then((response) => response.json())
      .then((data: { draft?: Draft | null; media?: typeof media; aiConfigured?: boolean; imageHint?: string }) => {
        if (data.draft) setDraft({ ...emptyDraft, ...data.draft });
        setMedia(data.media ?? []);
        setAiConfigured(Boolean(data.aiConfigured));
        setImageHint(data.imageHint ?? "");
      });
  }, [jobId]);

  async function post(action: string, extra: Record<string, unknown> = {}) {
    setError(null);
    setNotice(action === "local-images" ? "Die Bilder werden neu erzeugt. Das kann einen Moment dauern." : null);
    setBusy(true);
    try {
      const response = await fetch(`/api/jobs/${jobId}/ads`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          brandMode: draft.brand_mode,
          tone: draft.tone,
          hint: draft.hint,
          platforms,
          instruction,
          metaPrimary: draft.meta_primary,
          metaHeadline: draft.meta_headline,
          metaCta: draft.meta_cta,
          tiktokHook: draft.tiktok_hook,
          tiktokScript: draft.tiktok_script,
          tiktokCaption: draft.tiktok_caption,
          tiktokHashtags: draft.tiktok_hashtags,
          ...extra,
        }),
      });
      const data = (await response.json()) as {
        error?: string;
        draft?: Draft;
        media?: typeof media;
        feedback?: string;
        imageHint?: string;
      };
      if (!response.ok) {
        setNotice(null);
        setError(data.error || "Aktion fehlgeschlagen.");
        return;
      }
      if (data.draft) setDraft({ ...emptyDraft, ...data.draft });
      if (data.media) setMedia(data.media);
      if (data.imageHint) setImageHint(data.imageHint);
      setNotice(data.feedback || "Gespeichert.");
    } catch {
      setNotice(null);
      setError("Aktion fehlgeschlagen.");
    } finally {
      setBusy(false);
    }
  }

  async function onUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch(`/api/jobs/${jobId}/media`, { method: "POST", body: form });
    const data = (await response.json()) as { error?: string; media?: typeof media };
    if (!response.ok) {
      setError(data.error || "Upload fehlgeschlagen.");
      return;
    }
    setMedia(data.media ?? []);
    setNotice("Medien gespeichert.");
  }

  return (
    <div>
      <WizardSteps current={3} jobId={jobId} />
      {!aiConfigured ? (
        <p className="apply-form__hint">
          KI ist nicht eingerichtet. Sie können die Social-Texte von Hand schreiben. TikTok wird nicht gesendet.
        </p>
      ) : null}
      <form className="apply-form" onSubmit={(event) => { event.preventDefault(); void post("save"); }}>
        <label>
          Markendarstellung
          <select value={draft.brand_mode} onChange={(e) => setDraft({ ...draft, brand_mode: e.target.value })}>
            <option value="org">Nur CL Technology GmbH</option>
            <option value="dual">CL Technology GmbH und Kunde</option>
            <option value="kunde">Nur Kunde</option>
          </select>
        </label>
        <label>
          Tonalität
          <select value={draft.tone} onChange={(e) => setDraft({ ...draft, tone: e.target.value })}>
            <option value="professional">Professionell</option>
            <option value="friendly">Freundlich</option>
            <option value="urgent">Dringend</option>
          </select>
        </label>
        <label>
          Plattformen
          <select value={platforms} onChange={(e) => setPlatforms(e.target.value)}>
            <option value="meta">Meta (Facebook und Instagram)</option>
            <option value="tiktok">TikTok, nur Text</option>
            <option value="all">Meta und TikTok</option>
          </select>
        </label>
        <label>Zusätzlicher Hinweis<input value={draft.hint} onChange={(e) => setDraft({ ...draft, hint: e.target.value })} /></label>
        <div className="hero__actions">
          <button className="btn" type="button" disabled={busy} onClick={() => void post("generate")}>Social-Texte erzeugen</button>
          <button className="btn btn--ghost" type="button" disabled={busy} onClick={() => void post("local-images")}>Bilder neu erzeugen</button>
        </div>
        {imageHint ? <p className="apply-form__hint">{imageHint}</p> : null}
        <h2>Meta für Facebook und Instagram</h2>
        <label>Primärtext<textarea rows={5} value={draft.meta_primary} onChange={(e) => setDraft({ ...draft, meta_primary: e.target.value })} /></label>
        <label>Überschrift<input value={draft.meta_headline} onChange={(e) => setDraft({ ...draft, meta_headline: e.target.value })} /></label>
        <label>Handlungsaufforderung<input value={draft.meta_cta} onChange={(e) => setDraft({ ...draft, meta_cta: e.target.value })} /></label>
        <h2>TikTok, nur zum Kopieren</h2>
        <p className="apply-form__hint">TikTok wird in diesem Ablauf nicht gesendet.</p>
        <label>Hook<input value={draft.tiktok_hook} onChange={(e) => setDraft({ ...draft, tiktok_hook: e.target.value })} /></label>
        <label>Skript<textarea rows={4} value={draft.tiktok_script} onChange={(e) => setDraft({ ...draft, tiktok_script: e.target.value })} /></label>
        <label>Caption<textarea rows={3} value={draft.tiktok_caption} onChange={(e) => setDraft({ ...draft, tiktok_caption: e.target.value })} /></label>
        <label>Hashtags<input value={draft.tiktok_hashtags} onChange={(e) => setDraft({ ...draft, tiktok_hashtags: e.target.value })} /></label>
        <label>Überarbeitung<input value={instruction} onChange={(e) => setInstruction(e.target.value)} /></label>
        <button className="btn btn--ghost" type="button" onClick={() => void post("revise")}>Paket mit KI überarbeiten</button>
        {error ? <p className="apply-form__error">{error}</p> : null}
        {notice ? <p className="apply-form__success">{notice}</p> : null}
        <button className="btn" type="submit">Social-Entwurf speichern</button>
      </form>
      <form className="apply-form" onSubmit={onUpload}>
        <label>Bis zu drei Bilder und optional ein MP4<input name="files" type="file" accept=".png,.jpg,.jpeg,.webp,.svg,.mp4" multiple /></label>
        <button className="btn btn--ghost" type="submit">Medien hochladen</button>
      </form>
      <section className="ad-previews-block" aria-labelledby="ad-previews-title">
        <h2 id="ad-previews-title">Vorschau der erzeugten Bilder</h2>
        <div className="hero__actions">
          <button className="btn" type="button" disabled={busy} onClick={() => void post("local-images")}>
            Bilder neu erzeugen
          </button>
        </div>
        {error ? <p className="apply-form__error">{error}</p> : null}
        {notice ? <p className="apply-form__success">{notice}</p> : null}
        {media.some((item) => item.kind === "image") ? (
          <div className="ad-previews">
            {media
              .filter((item) => item.kind === "image")
              .map((item) => (
                <figure key={item.id}>
                  <img
                    src={`/api/jobs/${jobId}/media/${item.id}`}
                    alt={`${imageLabel(item.filename)} für diese Stellenanzeige`}
                  />
                  <figcaption>{imageLabel(item.filename)}</figcaption>
                </figure>
              ))}
          </div>
        ) : (
          <p className="apply-form__hint">Noch keine Bilder vorhanden. Erzeugen Sie die Bilder neu, damit die Vorschau erscheint.</p>
        )}
        {media.some((item) => item.kind === "video") ? (
          <ul>
            {media
              .filter((item) => item.kind === "video")
              .map((item) => (
                <li key={item.id}>Video: {item.filename}</li>
              ))}
          </ul>
        ) : null}
      </section>
      <p>
        <Link className="btn" href={`/verwaltung/stellenanzeige/${jobId}/screening`}>
          Weiter zum Screening
        </Link>
      </p>
    </div>
  );
}
