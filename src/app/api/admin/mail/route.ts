import { NextResponse } from "next/server";
import { isOwner } from "@/lib/admin";
import {
  getPublicMailSettings,
  saveMailSettings,
  type MailEncryption,
} from "@/lib/mail-settings";
import { isSameOriginRequest } from "@/lib/origin";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function clean(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function addressOk(value: string): boolean {
  if (!value) return true;
  const match = value.match(/<([^>]+)>/);
  return EMAIL_RE.test((match?.[1] ?? value).trim());
}

export async function GET() {
  if (!(await isOwner())) {
    return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  }
  return NextResponse.json(await getPublicMailSettings());
}

export async function PUT(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 403 });
  }
  if (!(await isOwner())) {
    return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  }

  const body = (await request.json()) as Record<string, unknown>;
  const host = clean(body.host, 200);
  const port = Number(body.port);
  const encryption = clean(body.encryption, 20) as MailEncryption;
  const username = clean(body.username, 200);
  const password = typeof body.password === "string" ? body.password : "";
  const sender = clean(body.sender, 200);
  const replyTo = clean(body.replyTo, 200);
  const contactTo = clean(body.contactTo, 200);

  if (!host || !sender) {
    return NextResponse.json(
      { error: "SMTP-Host und Absender sind erforderlich." },
      { status: 400 },
    );
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return NextResponse.json({ error: "Bitte geben Sie einen gültigen Port an." }, { status: 400 });
  }
  if (!["ssl", "starttls", "none"].includes(encryption)) {
    return NextResponse.json({ error: "Bitte wählen Sie eine Verschlüsselung." }, { status: 400 });
  }
  if (!addressOk(sender) || !addressOk(replyTo) || !addressOk(contactTo)) {
    return NextResponse.json(
      { error: "Bitte prüfen Sie Absender, Antwortadresse und Kontaktziel." },
      { status: 400 },
    );
  }

  const saved = await saveMailSettings({
    host,
    port,
    encryption: port === 465 && encryption === "starttls" ? "ssl" : encryption,
    username,
    password,
    sender,
    replyTo,
    contactTo,
  });
  return NextResponse.json(saved);
}
