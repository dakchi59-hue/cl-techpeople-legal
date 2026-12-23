import { NextResponse } from "next/server";
import { isOwner } from "@/lib/admin";
import { listApplicantsForJob } from "@/lib/admin-applications";
import { getJobAd, listJobAds } from "@/lib/jobs-db";

export async function GET(request: Request) {
  if (!(await isOwner())) return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  const jobId = Number(new URL(request.url).searchParams.get("jobId"));
  const jobs = (await listJobAds({ includeInactive: true })).map((job) => ({
    id: job.id,
    title: job.title,
    city: job.city || job.location,
  }));
  if (!Number.isInteger(jobId) || jobId < 1) {
    return NextResponse.json({ jobs, applicants: [] });
  }
  if (!(await getJobAd(jobId))) {
    return NextResponse.json({ error: "Anzeige nicht gefunden." }, { status: 404 });
  }
  return NextResponse.json({
    jobs,
    applicants: await listApplicantsForJob(jobId),
  });
}
