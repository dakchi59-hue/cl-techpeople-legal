import { NextResponse } from "next/server";
import { isOwner } from "@/lib/admin";
import { generateJobTexts, reviseJobTexts } from "@/lib/job-ai";
import { clean } from "@/lib/job-wizard";
import { isSameOriginRequest } from "@/lib/origin";
import { aiTextConfigured } from "@/lib/platform-settings";

export async function GET() {
  if (!(await isOwner())) {
    return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  }
  return NextResponse.json({ configured: await aiTextConfigured() });
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 403 });
  }
  if (!(await isOwner())) {
    return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  }
  if (!(await aiTextConfigured())) {
    return NextResponse.json(
      { error: "KI ist nicht eingerichtet. Sie können die Anzeigentexte von Hand schreiben." },
      { status: 400 },
    );
  }
  const body = (await request.json()) as Record<string, unknown>;
  const facts = {
    title: clean(body.title, 200),
    city: clean(body.city, 120),
    country: clean(body.country, 80),
    contractType: clean(body.contractType, 80),
    scheduleType: clean(body.scheduleType, 80),
    remote: body.remote === true ? "ja" : "nein",
    remoteScope: clean(body.remoteScope, 160),
    company: clean(body.clientCompany, 200),
  };
  try {
    if (body.mode === "revise") {
      const texts = await reviseJobTexts(
        facts,
        {
          description: clean(body.description, 8000),
          mission: clean(body.mission, 8000),
          profile: clean(body.profile, 8000),
        },
        clean(body.instruction, 1000),
      );
      return NextResponse.json(texts);
    }
    const texts = await generateJobTexts(facts, clean(body.instruction, 1000));
    return NextResponse.json(texts);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Die KI-Anfrage ist fehlgeschlagen." },
      { status: 400 },
    );
  }
}
