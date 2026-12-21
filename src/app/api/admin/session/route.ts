import { NextResponse } from "next/server";
import {
  OWNER_COOKIE,
  adminSecret,
  isLocalOwnerFallback,
  isOwner,
  ownerCookieValue,
  verifyAdminSecret,
} from "@/lib/admin";
import { isSameOriginRequest } from "@/lib/origin";

export async function GET() {
  return NextResponse.json({
    owner: await isOwner(),
    localFallback: isLocalOwnerFallback(),
    secretConfigured: adminSecret() !== "",
  });
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 403 });
  }
  if (isLocalOwnerFallback()) {
    return NextResponse.json({ owner: true, localFallback: true });
  }
  if (adminSecret() === "") {
    return NextResponse.json(
      { error: "ADMIN_SECRET ist nicht gesetzt." },
      { status: 503 },
    );
  }

  let body: { secret?: string };
  try {
    body = (await request.json()) as { secret?: string };
  } catch {
    return NextResponse.json({ error: "Ungültige Daten." }, { status: 400 });
  }

  if (!verifyAdminSecret(body.secret ?? "")) {
    return NextResponse.json({ error: "Schlüssel ungültig." }, { status: 401 });
  }

  const token = ownerCookieValue();
  const response = NextResponse.json({ owner: true });
  if (token) {
    response.cookies.set(OWNER_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
    });
  }
  return response;
}

export async function DELETE(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 403 });
  }
  const response = NextResponse.json({ owner: false });
  response.cookies.set(OWNER_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return response;
}
