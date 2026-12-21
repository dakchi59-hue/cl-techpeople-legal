import { NextResponse } from "next/server";
import { sendMail } from "@/lib/mail";
import { resolveMailSettings } from "@/lib/mail-settings";
import { sql } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/origin";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function clean(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Ungültige Daten." }, { status: 400 });
  }

  const name = clean(body.name, 160);
  const email = clean(body.email, 160).toLowerCase();
  const phone = clean(body.phone, 40);
  const message = clean(body.message, 4000);

  if (!name) {
    return NextResponse.json({ error: "Bitte geben Sie Ihren Namen an." }, { status: 400 });
  }
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json(
      { error: "Bitte geben Sie eine gültige E-Mail-Adresse an." },
      { status: 400 },
    );
  }
  if (message.length < 10) {
    return NextResponse.json(
      { error: "Bitte schreiben Sie eine Nachricht mit mindestens 10 Zeichen." },
      { status: 400 },
    );
  }

  const rows = await sql<{ id: string }>(
    `insert into contact_messages (name, email, phone, message)
     values ($1, $2, $3, $4)
     returning id`,
    [name, email, phone || null, message],
  );

  const settings = await resolveMailSettings();
  if (!settings || !settings.contactTo) {
    return NextResponse.json({
      ok: true,
      id: rows[0]?.id,
      mailSent: false,
      message:
        "Ihre Nachricht wurde gespeichert. Es wurde keine E-Mail gesendet, weil kein Kontaktziel oder kein Mailserver konfiguriert ist.",
    });
  }

  try {
    await sendMail({
      to: settings.contactTo,
      subject: `Kontaktanfrage von ${name}`,
      text: [
        `Name: ${name}`,
        `E-Mail: ${email}`,
        phone ? `Telefon: ${phone}` : "",
        "",
        message,
      ]
        .filter((line, index, all) => line !== "" || all[index - 1] !== "")
        .join("\n"),
      replyTo: email || settings.replyTo,
    });
  } catch {
    return NextResponse.json(
      {
        error:
          "Ihre Nachricht wurde gespeichert, konnte aber nicht per E-Mail zugestellt werden.",
        id: rows[0]?.id,
        mailSent: false,
      },
      { status: 502 },
    );
  }

  return NextResponse.json({
    ok: true,
    id: rows[0]?.id,
    mailSent: true,
    message: "Ihre Nachricht wurde erfolgreich übermittelt.",
  });
}
