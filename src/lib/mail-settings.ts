import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";
import { sql } from "@/lib/db";
import { sessionSecret } from "@/lib/session";

export const MAIL_DEFAULTS = {
  host: "smtp.ionos.de",
  port: 465,
  encryption: "ssl" as const,
  username: "info@spantalent.de",
  sender: "SpanTalent <info@spantalent.de>",
  replyTo: "info@spantalent.de",
  contactTo: "info@spantalent.de",
};

export type MailEncryption = "ssl" | "starttls" | "none";

export type MailSettingsPublic = {
  host: string;
  port: number;
  encryption: MailEncryption;
  username: string;
  sender: string;
  replyTo: string;
  contactTo: string;
  passwordSet: boolean;
  saved: boolean;
  source: "database" | "environment" | "defaults";
};

export type ResolvedMail = {
  host: string;
  port: number;
  encryption: MailEncryption;
  username: string;
  password: string;
  sender: string;
  replyTo: string;
  contactTo: string;
  source: "database" | "environment";
};

type MailRow = {
  host: string;
  port: number;
  encryption: MailEncryption;
  username: string;
  password_encrypted: string;
  sender: string;
  reply_to: string;
  contact_to: string;
};

function mailKey(): Buffer {
  return scryptSync(sessionSecret(), "cl-mail-settings", 32);
}

export function encryptMailPassword(password: string): string {
  if (!password) return "";
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", mailKey(), iv);
  const encrypted = Buffer.concat([cipher.update(password, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptMailPassword(stored: string): string {
  if (!stored) return "";
  const [ivHex, tagHex, dataHex] = stored.split(":");
  if (!ivHex || !tagHex || !dataHex) return "";
  const decipher = createDecipheriv("aes-256-gcm", mailKey(), Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  return Buffer.concat([
    decipher.update(Buffer.from(dataHex, "hex")),
    decipher.final(),
  ]).toString("utf8");
}

function envEncryption(port: number): MailEncryption {
  if (process.env.SMTP_SECURE === "1" || port === 465) return "ssl";
  return "none";
}

function envSettings(): ResolvedMail | null {
  const host = process.env.SMTP_HOST?.trim() ?? "";
  const sender = process.env.SMTP_FROM?.trim() ?? "";
  if (!host || !sender) return null;
  const port = Number(process.env.SMTP_PORT?.trim() || "587");
  return {
    host,
    port: Number.isFinite(port) && port > 0 ? port : 587,
    encryption: envEncryption(port),
    username: process.env.SMTP_USER?.trim() ?? "",
    password: process.env.SMTP_PASS?.trim() ?? "",
    sender,
    replyTo: sender,
    contactTo: "",
    source: "environment",
  };
}

async function loadRow(): Promise<MailRow | null> {
  const rows = await sql<MailRow>(
    `select host, port, encryption, username, password_encrypted, sender, reply_to, contact_to
     from mail_settings where id = 1`,
  );
  return rows[0] ?? null;
}

export async function getPublicMailSettings(): Promise<MailSettingsPublic> {
  const row = await loadRow();
  if (row) {
    return {
      host: row.host,
      port: Number(row.port),
      encryption: row.encryption,
      username: row.username,
      sender: row.sender,
      replyTo: row.reply_to,
      contactTo: row.contact_to,
      passwordSet: Boolean(row.password_encrypted),
      saved: true,
      source: "database",
    };
  }
  const env = envSettings();
  if (env) {
    return {
      host: env.host,
      port: env.port,
      encryption: env.encryption,
      username: env.username,
      sender: env.sender,
      replyTo: env.replyTo,
      contactTo: env.contactTo,
      passwordSet: Boolean(env.password),
      saved: false,
      source: "environment",
    };
  }
  return {
    ...MAIL_DEFAULTS,
    passwordSet: false,
    saved: false,
    source: "defaults",
  };
}

export async function resolveMailSettings(): Promise<ResolvedMail | null> {
  const row = await loadRow();
  if (row?.host.trim() && row.sender.trim()) {
    return {
      host: row.host.trim(),
      port: Number(row.port) || 465,
      encryption: row.encryption,
      username: row.username.trim(),
      password: decryptMailPassword(row.password_encrypted),
      sender: row.sender.trim(),
      replyTo: row.reply_to.trim(),
      contactTo: row.contact_to.trim(),
      source: "database",
    };
  }
  return envSettings();
}

export async function saveMailSettings(input: {
  host: string;
  port: number;
  encryption: MailEncryption;
  username: string;
  password: string;
  sender: string;
  replyTo: string;
  contactTo: string;
}): Promise<MailSettingsPublic> {
  const existing = await loadRow();
  const passwordEncrypted = input.password
    ? encryptMailPassword(input.password)
    : existing?.password_encrypted ?? "";
  await sql(
    `insert into mail_settings (
       id, host, port, encryption, username, password_encrypted, sender, reply_to, contact_to, updated_at
     ) values (1, $1, $2, $3, $4, $5, $6, $7, $8, now())
     on conflict (id) do update set
       host = excluded.host,
       port = excluded.port,
       encryption = excluded.encryption,
       username = excluded.username,
       password_encrypted = excluded.password_encrypted,
       sender = excluded.sender,
       reply_to = excluded.reply_to,
       contact_to = excluded.contact_to,
       updated_at = now()`,
    [
      input.host,
      input.port,
      input.encryption,
      input.username,
      passwordEncrypted,
      input.sender,
      input.replyTo,
      input.contactTo,
    ],
  );
  return getPublicMailSettings();
}
