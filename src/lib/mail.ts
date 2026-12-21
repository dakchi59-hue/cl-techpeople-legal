import { createConnection } from "node:net";
import { connect as tlsConnect } from "node:tls";

export function smtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_FROM?.trim(),
  );
}

export function isLocalDev(): boolean {
  return (process.env.CURSOR_APP_ID?.trim() ?? "") === "" && process.env.NODE_ENV !== "production";
}

function readReply(socket: NodeJS.ReadableStream): Promise<string> {
  return new Promise((resolve, reject) => {
    let buffer = "";
    const onData = (chunk: Buffer | string) => {
      buffer += chunk.toString();
      if (/^\d{3} /m.test(buffer.split("\n").filter(Boolean).at(-1) ?? "")) {
        socket.off("data", onData);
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

export async function sendMail(to: string, subject: string, text: string): Promise<void> {
  const host = process.env.SMTP_HOST?.trim() ?? "";
  const from = process.env.SMTP_FROM?.trim() ?? "";
  if (!host || !from) {
    throw new Error("SMTP ist nicht konfiguriert.");
  }
  const port = Number(process.env.SMTP_PORT?.trim() || "587");
  const user = process.env.SMTP_USER?.trim() ?? "";
  const pass = process.env.SMTP_PASS?.trim() ?? "";
  const secure = process.env.SMTP_SECURE === "1" || port === 465;

  const socket = secure
    ? tlsConnect({ host, port, servername: host })
    : createConnection({ host, port });

  await new Promise<void>((resolve, reject) => {
    socket.once(secure ? "secureConnect" : "connect", () => resolve());
    socket.once("error", reject);
  });

  try {
    await readReply(socket);
    await command(socket, "EHLO cl-technology.local");
    if (user && pass) {
      await command(socket, "AUTH LOGIN");
      await command(socket, Buffer.from(user).toString("base64"));
      await command(socket, Buffer.from(pass).toString("base64"));
    }
    await command(socket, `MAIL FROM:<${from}>`);
    await command(socket, `RCPT TO:<${to}>`);
    await command(socket, "DATA");
    const body = [
      `From: ${from}`,
      `To: ${to}`,
      `Subject: ${subject}`,
      "MIME-Version: 1.0",
      "Content-Type: text/plain; charset=utf-8",
      "",
      text,
      ".",
    ].join("\r\n");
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
