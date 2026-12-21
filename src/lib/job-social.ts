import { generateLeadImages } from "@/lib/job-images";
import { getJobAd } from "@/lib/jobs-db";
import { metaReady, readConfig, readSecret } from "@/lib/platform-settings";
import { sql } from "@/lib/db";

export type AdsDraft = {
  job_id: number;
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

export async function loadDraft(jobId: number): Promise<AdsDraft | null> {
  const rows = await sql<AdsDraft>("select * from job_ads_drafts where job_id = $1", [jobId]);
  return rows[0] ?? null;
}

export async function saveDraft(jobId: number, draft: Partial<AdsDraft>): Promise<AdsDraft> {
  const current = await loadDraft(jobId);
  const next = {
    brand_mode: draft.brand_mode ?? current?.brand_mode ?? "org",
    tone: draft.tone ?? current?.tone ?? "professional",
    hint: draft.hint ?? current?.hint ?? "",
    meta_primary: draft.meta_primary ?? current?.meta_primary ?? "",
    meta_headline: draft.meta_headline ?? current?.meta_headline ?? "",
    meta_cta: draft.meta_cta ?? current?.meta_cta ?? "",
    tiktok_hook: draft.tiktok_hook ?? current?.tiktok_hook ?? "",
    tiktok_script: draft.tiktok_script ?? current?.tiktok_script ?? "",
    tiktok_caption: draft.tiktok_caption ?? current?.tiktok_caption ?? "",
    tiktok_hashtags: draft.tiktok_hashtags ?? current?.tiktok_hashtags ?? "",
  };
  await sql(
    `insert into job_ads_drafts (
      job_id, brand_mode, tone, hint, meta_primary, meta_headline, meta_cta,
      tiktok_hook, tiktok_script, tiktok_caption, tiktok_hashtags, updated_at
    ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11, now())
    on conflict (job_id) do update set
      brand_mode=excluded.brand_mode, tone=excluded.tone, hint=excluded.hint,
      meta_primary=excluded.meta_primary, meta_headline=excluded.meta_headline, meta_cta=excluded.meta_cta,
      tiktok_hook=excluded.tiktok_hook, tiktok_script=excluded.tiktok_script,
      tiktok_caption=excluded.tiktok_caption, tiktok_hashtags=excluded.tiktok_hashtags, updated_at=now()`,
    [
      jobId,
      next.brand_mode,
      next.tone,
      next.hint,
      next.meta_primary,
      next.meta_headline,
      next.meta_cta,
      next.tiktok_hook,
      next.tiktok_script,
      next.tiktok_caption,
      next.tiktok_hashtags,
    ],
  );
  return (await loadDraft(jobId))!;
}

export async function replaceLeadImages(jobId: number): Promise<string[]> {
  const job = await getJobAd(jobId);
  if (!job) throw new Error("Anzeige nicht gefunden.");
  const images = await generateLeadImages(job);
  await sql(
    "delete from job_ad_media where job_id = $1 and kind = 'image' and (mime = 'image/svg+xml' or filename like 'motiv-%')",
    [jobId],
  );
  for (const image of images) {
    await sql(
      `insert into job_ad_media (job_id, kind, filename, mime, content)
       values ($1, 'image', $2, $3, $4)`,
      [jobId, image.filename, image.mime, image.content],
    );
  }
  return images.map((image) => image.source);
}

export async function ensureLocalImages(jobId: number): Promise<void> {
  const existing = await sql<{ mime: string; filename: string }>(
    "select mime, filename from job_ad_media where job_id = $1 and kind = 'image'",
    [jobId],
  );
  const photographic = existing.some((item) => item.mime !== "image/svg+xml" && !item.filename.endsWith(".svg"));
  if (photographic) return;
  await replaceLeadImages(jobId);
}

export async function listMedia(jobId: number) {
  return sql<{ id: number; kind: string; filename: string; mime: string }>(
    "select id, kind, filename, mime from job_ad_media where job_id = $1 order by id",
    [jobId],
  );
}

export async function screeningConfirmed(jobId: number): Promise<boolean> {
  const rows = await sql<{ confirmed_at: string | null }>(
    "select confirmed_at from job_screening_meta where job_id = $1",
    [jobId],
  );
  return Boolean(rows[0]?.confirmed_at);
}

export async function publishMeta(jobId: number, status: string, confirmed: boolean): Promise<{ ok: true; status: string } | { error: string }> {
  if (!confirmed) return { error: "Bitte bestätigen Sie die Veröffentlichung." };
  if (!(await screeningConfirmed(jobId))) {
    return { error: "Bitte bestätigen Sie zuerst die Screening-Fragen." };
  }
  if (!(await metaReady())) {
    return { error: "Meta ist nicht eingerichtet. Die Kampagne wurde nicht gesendet." };
  }
  const job = await getJobAd(jobId);
  const draft = await loadDraft(jobId);
  if (!job || !draft?.meta_primary || !draft.meta_headline) {
    return { error: "Bitte erzeugen oder schreiben Sie zuerst die Meta-Texte." };
  }
  const publishStatus = status === "ACTIVE" ? "ACTIVE" : "PAUSED";
  const config = await readConfig("meta");
  const token = await readSecret("meta", "access_token");
  const version = String(config.api_version || "v21.0");
  const account = String(config.ad_account_id).replace(/^act_/, "");
  const landing = `/karriere/${job.id}`;
  try {
    const campaign = await graphPost(`https://graph.facebook.com/${version}/act_${account}/campaigns`, token, {
      name: `${job.reference || job.title} Traffic`,
      objective: "OUTCOME_TRAFFIC",
      status: publishStatus,
      special_ad_categories: JSON.stringify(["EMPLOYMENT"]),
    });
    await sql(
      "insert into meta_publish_log (job_id, status, detail) values ($1,$2,$3)",
      [jobId, publishStatus, `campaign ${campaign.id ?? ""} ${landing}`],
    );
    return { ok: true, status: publishStatus };
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Meta-Versand fehlgeschlagen.";
    await sql("insert into meta_publish_log (job_id, status, detail) values ($1,$2,$3)", [
      jobId,
      "FAILED",
      detail.slice(0, 500),
    ]);
    return { error: "Die Meta-Kampagne konnte nicht gesendet werden." };
  }
}

async function graphPost(url: string, token: string, fields: Record<string, string>): Promise<{ id?: string }> {
  const body = new URLSearchParams({ ...fields, access_token: token });
  const response = await fetch(url, { method: "POST", body });
  const data = (await response.json()) as { id?: string; error?: { message?: string } };
  if (!response.ok) throw new Error(data.error?.message || "Meta-Antwort ungültig.");
  return data;
}
