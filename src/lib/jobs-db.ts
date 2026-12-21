import { sql } from "@/lib/db";

export type JobAd = {
  id: number;
  title: string;
  location: string;
  employment_type: string;
  focus: string;
  summary: string;
  description: string;
};

export async function listJobAds(): Promise<JobAd[]> {
  return sql<JobAd>(
    `select id, title, location, employment_type, focus, summary, description
     from job_ads order by id desc`,
  );
}

export async function getJobAd(id: number): Promise<JobAd | undefined> {
  const rows = await sql<JobAd>(
    `select id, title, location, employment_type, focus, summary, description
     from job_ads where id = $1`,
    [id],
  );
  return rows[0];
}
