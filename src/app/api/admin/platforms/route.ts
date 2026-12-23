import { NextResponse } from "next/server";
import { isOwner } from "@/lib/admin";
import {
  BUILTIN_SERVICES,
  deleteCustomPlatform,
  listPublicPlatforms,
  saveCustomPlatform,
  savePlatform,
  type BuiltinService,
} from "@/lib/platform-settings";
import { isSameOriginRequest } from "@/lib/origin";
import { lookupProviderSetup } from "@/lib/provider-lookup";

export async function GET() {
  if (!(await isOwner())) {
    return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  }
  return NextResponse.json(await listPublicPlatforms());
}

export async function PUT(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 403 });
  }
  if (!(await isOwner())) {
    return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  }
  const body = (await request.json()) as Record<string, unknown>;
  const action = typeof body.action === "string" ? body.action : "save";
  try {
    if (action === "save" && BUILTIN_SERVICES.includes(body.service as BuiltinService)) {
      const saved = await savePlatform(body.service as BuiltinService, body);
      return NextResponse.json({ ...(await listPublicPlatforms()), saved });
    }
    if (action === "save_custom") {
      await saveCustomPlatform({
        id: typeof body.id === "string" ? body.id : undefined,
        label: typeof body.label === "string" ? body.label : "",
        baseUrl: typeof body.baseUrl === "string" ? body.baseUrl : "",
        notes: typeof body.notes === "string" ? body.notes : "",
        apiKey: typeof body.apiKey === "string" ? body.apiKey : "",
      });
      return NextResponse.json(await listPublicPlatforms());
    }
    if (action === "delete_custom" && typeof body.id === "string") {
      await deleteCustomPlatform(body.id);
      return NextResponse.json(await listPublicPlatforms());
    }
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Speichern fehlgeschlagen." },
      { status: 400 },
    );
  }
  return NextResponse.json({ error: "Unbekannte Aktion." }, { status: 400 });
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 403 });
  }
  if (!(await isOwner())) {
    return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  }
  const body = (await request.json()) as Record<string, unknown>;
  const service = body.service === "images" || body.service === "ai_text" ? body.service : null;
  const provider = typeof body.provider === "string" ? body.provider : "";
  if (!service || !provider) {
    return NextResponse.json({ error: "Anbieter fehlt." }, { status: 400 });
  }
  const result = await lookupProviderSetup({
    service,
    provider,
    typedKey: typeof body.apiKey === "string" ? body.apiKey : "",
  });
  return NextResponse.json(result);
}
