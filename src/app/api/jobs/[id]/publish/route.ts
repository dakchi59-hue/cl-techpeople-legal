import { NextResponse } from "next/server";
import { isOwner } from "@/lib/admin";
import { clean } from "@/lib/job-wizard";
import { publishMeta, screeningConfirmed } from "@/lib/job-social";
import { metaReady, readConfig } from "@/lib/platform-settings";
import { isSameOriginRequest } from "@/lib/origin";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  if (!(await isOwner())) return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  const jobId = Number((await context.params).id);
  const config = await readConfig("meta");
  return NextResponse.json({
    ready: await metaReady(),
    screeningConfirmed: await screeningConfirmed(jobId),
    publishStatus: config.publish_status === "ACTIVE" ? "ACTIVE" : "PAUSED",
    dailyBudgetEur: config.daily_budget_eur,
    campaignDays: config.campaign_days,
    countries: config.countries,
  });
}

export async function POST(request: Request, context: RouteContext) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 403 });
  }
  if (!(await isOwner())) return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  const jobId = Number((await context.params).id);
  const body = (await request.json()) as Record<string, unknown>;
  const result = await publishMeta(jobId, clean(body.publishStatus, 20) || "PAUSED", body.confirmed === true);
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json(result);
}
