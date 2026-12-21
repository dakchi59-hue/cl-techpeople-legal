import { randomBytes } from "node:crypto";
import { sql } from "@/lib/db";
import { isLocalDev, sendMail, siteOrigin, smtpConfigured } from "@/lib/mail";

export async function issueConfirmation(
  request: Request,
  userId: number,
  email: string,
): Promise<{ mailSent: boolean; confirmUrl?: string; notice: string }> {
  const token = randomBytes(24).toString("hex");
  await sql(
    `insert into email_tokens (token, user_id, purpose, expires_at)
     values ($1, $2, 'confirm', now() + interval '2 days')`,
    [token, userId],
  );
  const confirmUrl = `${siteOrigin(request)}/bestaetigen?token=${token}`;

  if (smtpConfigured()) {
    await sendMail(
      email,
      "Bitte bestätigen Sie Ihre E-Mail-Adresse",
      `Bitte bestätigen Sie Ihr Konto bei CL Technology GmbH:\n${confirmUrl}\n`,
    );
    return {
      mailSent: true,
      notice: "Wir haben eine Bestätigungs-E-Mail gesendet. Bitte prüfen Sie Ihr Postfach.",
    };
  }

  if (isLocalDev()) {
    return {
      mailSent: false,
      confirmUrl,
      notice:
        "Es wurde keine E-Mail gesendet, weil SMTP nicht konfiguriert ist. Zur lokalen Entwicklung können Sie den Bestätigungslink hier öffnen.",
    };
  }

  return {
    mailSent: false,
    notice:
      "Es wurde keine E-Mail gesendet, weil SMTP nicht konfiguriert ist. Das Konto bleibt unbestätigt.",
  };
}
