import { randomBytes } from "node:crypto";
import { safeApplicationReturn } from "@/lib/apply-return";
import { sql } from "@/lib/db";
import { isLocalDev, sendMail, siteOrigin, smtpConfigured } from "@/lib/mail";
import { resolveMailSettings } from "@/lib/mail-settings";

export async function issueConfirmation(
  request: Request,
  userId: number,
  email: string,
  weiter?: string,
): Promise<{ mailSent: boolean; confirmUrl?: string; notice: string }> {
  const token = randomBytes(24).toString("hex");
  await sql(
    `insert into email_tokens (token, user_id, purpose, expires_at)
     values ($1, $2, 'confirm', now() + interval '2 days')`,
    [token, userId],
  );
  const next = safeApplicationReturn(weiter);
  const confirmUrl = `${siteOrigin(request)}/bestaetigen?token=${token}${
    next ? `&weiter=${encodeURIComponent(next)}` : ""
  }`;

  if (await smtpConfigured()) {
    const settings = await resolveMailSettings();
    await sendMail({
      to: email,
      subject: "Bitte bestätigen Sie Ihre E-Mail-Adresse",
      text: `Bitte bestätigen Sie Ihr Konto bei CL Technology GmbH:\n${confirmUrl}\n`,
      replyTo: settings?.replyTo,
    });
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
