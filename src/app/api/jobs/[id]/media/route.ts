import { NextResponse } from "next/server";
import { isOwner } from "@/lib/admin";
import { listMedia } from "@/lib/job-social";
import { sql } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/origin";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 403 });
  }
  if (!(await isOwner())) return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  const jobId = Number((await context.params).id);
  const form = await request.formData();
  const files = form.getAll("files").filter((item): item is File => item instanceof File);
  const images = files.filter((file) => /\.(png|jpe?g|webp|svg)$/i.test(file.name));
  const videos = files.filter((file) => /\.mp4$/i.test(file.name));
  if (images.length > 3) {
    return NextResponse.json({ error: "Höchstens drei Bilder sind erlaubt." }, { status: 400 });
  }
  if (images.length) {
    await sql("delete from job_ad_media where job_id = $1 and kind = 'image'", [jobId]);
    for (const file of images.slice(0, 3)) {
      const bytes = Buffer.from(await file.arrayBuffer());
      await sql(
        `insert into job_ad_media (job_id, kind, filename, mime, content) values ($1,'image',$2,$3,$4)`,
        [jobId, file.name.slice(0, 180), file.type || "application/octet-stream", bytes],
      );
    }
  }
  if (videos[0]) {
    await sql("delete from job_ad_media where job_id = $1 and kind = 'video'", [jobId]);
    const file = videos[0];
    const bytes = Buffer.from(await file.arrayBuffer());
    await sql(
      `insert into job_ad_media (job_id, kind, filename, mime, content) values ($1,'video',$2,$3,$4)`,
      [jobId, file.name.slice(0, 180), file.type || "video/mp4", bytes],
    );
  }
  return NextResponse.json({ media: await listMedia(jobId) });
}
