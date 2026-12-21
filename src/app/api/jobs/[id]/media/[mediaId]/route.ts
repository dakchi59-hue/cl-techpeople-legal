import { NextResponse } from "next/server";
import { isOwner } from "@/lib/admin";
import { sql } from "@/lib/db";

type RouteContext = { params: Promise<{ id: string; mediaId: string }> };

const IMAGE_TYPES: Record<string, string> = {
  "image/svg+xml": "image/svg+xml",
  "image/png": "image/png",
  "image/jpeg": "image/jpeg",
  "image/webp": "image/webp",
};

function imageType(mime: string, filename: string): string | null {
  if (IMAGE_TYPES[mime]) return mime;
  if (/\.svg$/i.test(filename)) return "image/svg+xml";
  if (/\.png$/i.test(filename)) return "image/png";
  if (/\.jpe?g$/i.test(filename)) return "image/jpeg";
  if (/\.webp$/i.test(filename)) return "image/webp";
  return null;
}

export async function GET(_request: Request, context: RouteContext) {
  if (!(await isOwner())) {
    return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  }
  const { id, mediaId } = await context.params;
  const jobId = Number(id);
  const itemId = Number(mediaId);
  if (!Number.isInteger(jobId) || !Number.isInteger(itemId)) {
    return NextResponse.json({ error: "Nicht gefunden." }, { status: 404 });
  }
  const rows = await sql<{
    filename: string;
    mime: string;
    kind: string;
    content: Buffer | Uint8Array;
  }>(
    "select filename, mime, kind, content from job_ad_media where id = $1 and job_id = $2",
    [itemId, jobId],
  );
  const row = rows[0];
  const contentType = row ? imageType(row.mime, row.filename) : null;
  if (!row || row.kind !== "image" || !contentType) {
    return NextResponse.json({ error: "Nicht gefunden." }, { status: 404 });
  }
  const filename = row.filename.replace(/["\r\n]/g, "");
  return new NextResponse(Buffer.from(row.content), {
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `inline; filename="${filename}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
