import { NextResponse } from "next/server";
import { isOwner } from "@/lib/admin";
import { generateSocialPackage, reviseSocialPackage } from "@/lib/job-ai";
import { imageGenerationHint } from "@/lib/job-images";
import { clean } from "@/lib/job-wizard";
import { getJobAd } from "@/lib/jobs-db";
import { ensureLocalImages, listMedia, loadDraft, replaceLeadImages, saveDraft } from "@/lib/job-social";
import { aiTextConfigured } from "@/lib/platform-settings";
import { isSameOriginRequest } from "@/lib/origin";

type RouteContext = { params: Promise<{ id: string }> };

export const maxDuration = 300;

export async function GET(_request: Request, context: RouteContext) {
  if (!(await isOwner())) return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  const jobId = Number((await context.params).id);
  const job = await getJobAd(jobId);
  if (!job) return NextResponse.json({ error: "Anzeige nicht gefunden." }, { status: 404 });
  return NextResponse.json({
    job,
    draft: await loadDraft(jobId),
    media: await listMedia(jobId),
    aiConfigured: await aiTextConfigured(),
    imageHint: await imageGenerationHint(),
  });
}

export async function POST(request: Request, context: RouteContext) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 403 });
  }
  if (!(await isOwner())) return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  const jobId = Number((await context.params).id);
  const job = await getJobAd(jobId);
  if (!job) return NextResponse.json({ error: "Anzeige nicht gefunden." }, { status: 404 });
  const body = (await request.json()) as Record<string, unknown>;
  const action = clean(body.action, 40);

  if (action === "save") {
    const draft = await saveDraft(jobId, {
      brand_mode: clean(body.brandMode, 20) || job.brand_mode,
      tone: clean(body.tone, 40) || "professional",
      hint: clean(body.hint, 500),
      meta_primary: clean(body.metaPrimary, 2000),
      meta_headline: clean(body.metaHeadline, 200),
      meta_cta: clean(body.metaCta, 80),
      tiktok_hook: clean(body.tiktokHook, 300),
      tiktok_script: clean(body.tiktokScript, 2000),
      tiktok_caption: clean(body.tiktokCaption, 500),
      tiktok_hashtags: clean(body.tiktokHashtags, 300),
    });
    return NextResponse.json({ draft, media: await listMedia(jobId) });
  }

  if (action === "generate" || action === "revise") {
    if (!(await aiTextConfigured())) {
      return NextResponse.json(
        { error: "KI ist nicht eingerichtet. Sie können die Social-Texte von Hand schreiben." },
        { status: 400 },
      );
    }
    try {
      const current = await loadDraft(jobId);
      const pack =
        action === "revise"
          ? await reviseSocialPackage(
              {
                metaPrimary: current?.meta_primary ?? "",
                metaHeadline: current?.meta_headline ?? "",
                metaCta: current?.meta_cta ?? "",
                tiktokHook: current?.tiktok_hook ?? "",
                tiktokScript: current?.tiktok_script ?? "",
                tiktokCaption: current?.tiktok_caption ?? "",
                tiktokHashtags: current?.tiktok_hashtags ?? "",
                feedback: "",
              },
              clean(body.instruction, 1000),
            )
          : await generateSocialPackage({
              title: job.title,
              city: job.city,
              country: job.country,
              contract: job.contract_type,
              schedule: job.employment_type,
              reference: job.reference,
              description: job.description,
              mission: job.mission,
              profile: job.profile,
              brandMode: clean(body.brandMode, 20) || job.brand_mode,
              tone: clean(body.tone, 40) || "professional",
              hint: clean(body.hint, 500),
              platforms: clean(body.platforms, 20) || "all",
            });
      const draft = await saveDraft(jobId, {
        brand_mode: clean(body.brandMode, 20) || job.brand_mode,
        tone: clean(body.tone, 40) || "professional",
        hint: clean(body.hint, 500),
        meta_primary: pack.metaPrimary,
        meta_headline: pack.metaHeadline,
        meta_cta: pack.metaCta,
        tiktok_hook: pack.tiktokHook,
        tiktok_script: pack.tiktokScript,
        tiktok_caption: pack.tiktokCaption,
        tiktok_hashtags: pack.tiktokHashtags,
      });
      if (clean(body.platforms, 20) !== "tiktok") await ensureLocalImages(jobId);
      return NextResponse.json({ draft, media: await listMedia(jobId), feedback: pack.feedback });
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : "Social-Texte konnten nicht erzeugt werden." },
        { status: 400 },
      );
    }
  }

  if (action === "local-images") {
    try {
      const sources = await replaceLeadImages(jobId);
      const stock = sources.filter((source) => source === "openverse-real").length;
      const configured = sources.filter((source) => source === "openai" || source === "gemini" || source === "generic").length;
      const feedback =
        stock === 3
          ? "Drei Motive mit echten Fotos erzeugt."
          : configured === 3
            ? "Drei Motive mit dem gespeicherten Bildanbieter erzeugt."
            : stock > 0
              ? `Drei Motive erzeugt. ${stock} davon sind echte Fotos.`
              : "Drei Motive erzeugt.";
      return NextResponse.json({
        media: await listMedia(jobId),
        feedback,
        imageHint: await imageGenerationHint(),
      });
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : "Die Motive konnten nicht erzeugt werden." },
        { status: 400 },
      );
    }
  }

  return NextResponse.json({ error: "Unbekannte Aktion." }, { status: 400 });
}
