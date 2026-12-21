import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { sql } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/origin";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const user = await getSessionUser();
  if (!user?.confirmed) {
    return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  }
  const { id } = await context.params;
  const rows = await sql<{
    filename: string;
    mime: string;
    content: Buffer | Uint8Array;
    user_id: number;
  }>("select filename, mime, content, user_id from documents where id = $1", [Number(id)]);
  const row = rows[0];
  if (!row || (Number(row.user_id) !== user.id && user.role !== "admin")) {
    return NextResponse.json({ error: "Nicht gefunden." }, { status: 404 });
  }
  const body = Buffer.from(row.content);
  return new NextResponse(body, {
    headers: {
      "Content-Type": row.mime || "application/octet-stream",
      "Content-Disposition": `attachment; filename="${row.filename.replace(/"/g, "")}"`,
    },
  });
}

export async function DELETE(request: Request, context: RouteContext) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 403 });
  }
  const user = await getSessionUser();
  if (!user?.confirmed) {
    return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  }
  const { id } = await context.params;
  await sql("delete from documents where id = $1 and user_id = $2", [Number(id), user.id]);
  return NextResponse.json({ ok: true });
}
