import { createConnection, isIP, type Socket } from "node:net";
import { connect as tlsConnect, TLSSocket } from "node:tls";
import { resolveMailSettings, type MailEncryption, type ResolvedMail } from "@/lib/mail-settings";

export function isLocalDev(): boolean {
  return (process.env.CURSOR_APP_ID?.trim() ?? "") === "" && process.env.NODE_ENV !== "production";
}

export async function smtpConfigured(): Promise<boolean> {
  return Boolean(await resolveMailSettings());
}

function readReply(socket: NodeJS.ReadableStream): Promise<string> {
  return new Promise((resolve, reject) => {
    let buffer = "";
    const onData = (chunk: Buffer | string) => {
      buffer += chunk.toString();
      if (/^\d{3} /m.test(buffer.split("\n").filter(Boolean).at(-1) ?? "")) {
        socket.off("data", onData);
        socket.off("error", reject);
        resolve(buffer);
      }
    };
    socket.on("data", onData);
    socket.on("error", reject);
  });
}

async function command(
  socket: NodeJS.WritableStream & NodeJS.ReadableStream,
  line: string,
): Promise<string> {
  socket.write(`${line}\r\n`);
  const reply = await readReply(socket);
  if (!/^[23]/.test(reply)) {
    throw new Error(`SMTP error: ${reply.trim()}`);
  }
  return reply;
}

export function envelopeAddress(value: string): string {
  const match = value.match(/<([^>]+)>/);
  return (match?.[1] ?? value).trim();
}

export function usesImplicitTls(port: number, encryption: MailEncryption): boolean {
  return encryption === "ssl" || port === 465;
}

async function openSocket(settings: ResolvedMail): Promise<NodeJS.WritableStream & NodeJS.ReadableStream> {
  const implicitTls = usesImplicitTls(settings.port, settings.encryption);
  if (implicitTls) {
    const socket = tlsConnect({
      host: settings.host,
      port: settings.port,
      servername: isIP(settings.host) ? undefined : settings.host,
    });
    await new Promise<void>((resolve, reject) => {
      socket.once("secureConnect", () => resolve());
      socket.once("error", reject);
    });
    return socket;
  }

  const socket = createConnection({ host: settings.host, port: settings.port });
  await new Promise<void>((resolve, reject) => {
    socket.once("connect", () => resolve());
    socket.once("error", reject);
  });
  return socket;
}

async function upgradeStartTls(
  socket: NodeJS.WritableStream & NodeJS.ReadableStream,
  host: string,
): Promise<TLSSocket> {
  await command(socket, "STARTTLS");
  const plain = socket as Socket;
  const secure = tlsConnect({
    socket: plain,
    servername: isIP(host) ? undefined : host,
  });
  await new Promise<void>((resolve, reject) => {
    secure.once("secureConnect", () => resolve());
    secure.once("error", reject);
  });
  return secure;
}

export type OutgoingMail = {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
};

export async function sendMail(message: OutgoingMail): Promise<void> {
  const settings = await resolveMailSettings();
  if (!settings) {
    throw new Error("SMTP ist nicht konfiguriert.");
  }

  let socket = await openSocket(settings);
  try {
    await readReply(socket);
    await command(socket, "EHLO cl-technology.local");
    if (settings.encryption === "starttls" && !usesImplicitTls(settings.port, settings.encryption)) {
      socket = await upgradeStartTls(socket, settings.host);
      await command(socket, "EHLO cl-technology.local");
    }
    if (settings.username && settings.password) {
      await command(socket, "AUTH LOGIN");
      await command(socket, Buffer.from(settings.username).toString("base64"));
      await command(socket, Buffer.from(settings.password).toString("base64"));
    }
    const fromAddress = envelopeAddress(settings.sender);
    const replyTo = message.replyTo?.trim() || settings.replyTo;
    await command(socket, `MAIL FROM:<${fromAddress}>`);
    await command(socket, `RCPT TO:<${envelopeAddress(message.to)}>`);
    await command(socket, "DATA");
    const headers = [
      `From: ${settings.sender}`,
      `To: ${message.to}`,
      `Subject: ${message.subject}`,
      "MIME-Version: 1.0",
      "Content-Type: text/plain; charset=utf-8",
    ];
    if (replyTo) headers.push(`Reply-To: ${replyTo}`);
    const body = [...headers, "", message.text, "."].join("\r\n");
    socket.write(`${body}\r\n`);
    const dataReply = await readReply(socket);
    if (!/^2/.test(dataReply)) throw new Error(`SMTP error: ${dataReply.trim()}`);
    await command(socket, "QUIT");
  } finally {
    socket.end();
  }
}

export function siteOrigin(request: Request): string {
  const configured = process.env.SITE_ORIGIN?.trim();
  if (configured) return configured.replace(/\/$/, "");
  const host = request.headers.get("host");
  if (host) {
    const proto = request.headers.get("x-forwarded-proto") || "http";
    return `${proto}://${host}`;
  }
  return new URL(request.url).origin;
}
