import { matchingPercent } from "@/lib/application-match";
import { extractCvText } from "@/lib/cv-parse";
import { sql } from "@/lib/db";
import { getJobAd, type JobAd } from "@/lib/jobs-db";
import { visitSourceLabel } from "@/lib/visit-source";

export type AdminApplicant = {
  applicationId: number;
  reference: string;
  name: string;
  jobTitle: string;
  email: string;
  phone: string;
  location: string;
  availability: string;
  matching: number | null;
  matchingLabel: string;
  cvHref: string;
  profileHref: string;
  sourceLabel: string;
};

function referenceOf(id: number): string {
  return `CL-${String(id).padStart(4, "0")}`;
}

function jobRequirementText(job: JobAd): string {
  return [job.title, job.focus, job.summary, job.description, job.mission, job.profile, job.city, job.remote_scope]
    .filter(Boolean)
    .join(" ");
}

export async function listApplicantsForJob(jobId: number): Promise<AdminApplicant[]> {
  const job = await getJobAd(jobId);
  if (!job) return [];
  const rows = await sql<{
    id: number;
    user_id: number | null;
    first_name: string;
    last_name: string;
    email: string;
    phone: string | null;
    position_title: string;
    available_from: string | null;
    visit_source: string | null;
  }>(
    `select id, user_id, first_name, last_name, email, phone, position_title, available_from, visit_source
     from applications
     where position_id = $1
     order by id desc`,
    [String(jobId)],
  );

  const applicants: AdminApplicant[] = [];
  for (const row of rows) {
    const userId = row.user_id ? Number(row.user_id) : 0;
    const profile = userId
      ? (
          await sql<{
            first_name: string;
            last_name: string;
            phone: string;
            city: string;
            country: string;
            available_from: string;
            profession: string;
            description: string;
          }>(
            `select first_name, last_name, phone, city, country, available_from, profession, description
             from profiles where user_id = $1`,
            [userId],
          )
        )[0]
      : undefined;
    const skills = userId
      ? await sql<{ name: string }>("select name from profile_skills where user_id = $1", [userId])
      : [];
    const experience = userId
      ? await sql<{ position: string; description: string }>(
          "select position, description from profile_experience where user_id = $1",
          [userId],
        )
      : [];
    const education = userId
      ? await sql<{ diploma: string; description: string }>(
          "select diploma, description from profile_education where user_id = $1",
          [userId],
        )
      : [];
    const cv = userId
      ? (
          await sql<{ id: number; filename: string; content: Buffer | Uint8Array }>(
            "select id, filename, content from documents where user_id = $1 and kind = 'cv' order by id desc limit 1",
            [userId],
          )
        )[0]
      : undefined;

    let cvText = "";
    if (cv) {
      try {
        cvText = await extractCvText(cv.filename, Buffer.from(cv.content));
      } catch {
        cvText = "";
      }
    }

    const candidateText = [
      profile?.profession,
      profile?.description,
      profile?.city,
      ...skills.map((item) => item.name),
      ...experience.map((item) => `${item.position} ${item.description}`),
      ...education.map((item) => `${item.diploma} ${item.description}`),
      cvText,
    ]
      .filter(Boolean)
      .join(" ");

    const matching = matchingPercent(jobRequirementText(job), candidateText);
    const name = [profile?.first_name || row.first_name, profile?.last_name || row.last_name]
      .filter(Boolean)
      .join(" ")
      .trim();
    const location = [profile?.city, profile?.country].filter(Boolean).join(", ");
    applicants.push({
      applicationId: Number(row.id),
      reference: referenceOf(Number(row.id)),
      name,
      jobTitle: row.position_title || job.title,
      email: row.email,
      phone: profile?.phone || row.phone || "",
      location,
      availability: profile?.available_from || row.available_from || "",
      matching,
      matchingLabel: matching === null ? "Matching nicht berechenbar" : `${matching} %`,
      cvHref: cv ? `/api/profile/documents/${cv.id}` : "",
      profileHref: profile && userId ? `/verwaltung/bewerbungen/profil/${userId}` : "",
      sourceLabel: visitSourceLabel(row.visit_source),
    });
  }

  applicants.sort((left, right) => {
    if (left.matching === null && right.matching === null) return right.applicationId - left.applicationId;
    if (left.matching === null) return 1;
    if (right.matching === null) return -1;
    if (right.matching !== left.matching) return right.matching - left.matching;
    return right.applicationId - left.applicationId;
  });
  return applicants;
}
