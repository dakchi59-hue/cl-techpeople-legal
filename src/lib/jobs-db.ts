import { sql } from "@/lib/db";

export type JobAd = {
  id: number;
  title: string;
  location: string;
  employment_type: string;
  focus: string;
  summary: string;
  description: string;
  contract_type: string;
  country: string;
  city: string;
  remote: boolean;
  remote_scope: string;
  client_company: string;
  client_first_name: string;
  client_last_name: string;
  client_profession: string;
  client_email: string;
  client_phone: string;
  mission: string;
  profile: string;
  brand_mode: string;
  contact_first_name: string;
  contact_last_name: string;
  contact_profession: string;
  contact_email: string;
  contact_phone: string;
  reference: string;
  active: boolean;
};

const JOB_COLUMNS = `id, title, location, employment_type, focus, summary, description,
  contract_type, country, city, remote, remote_scope, client_company,
  client_first_name, client_last_name, client_profession, client_email, client_phone,
  mission, profile, brand_mode, contact_first_name, contact_last_name, contact_profession,
  contact_email, contact_phone, reference, active`;

export async function listJobAds(options?: { includeInactive?: boolean }): Promise<JobAd[]> {
  if (options?.includeInactive) {
    return sql<JobAd>(`select ${JOB_COLUMNS} from job_ads order by id desc`);
  }
  return sql<JobAd>(`select ${JOB_COLUMNS} from job_ads where active = true order by id desc`);
}

export async function getJobAd(id: number): Promise<JobAd | undefined> {
  const rows = await sql<JobAd>(`select ${JOB_COLUMNS} from job_ads where id = $1`, [id]);
  return rows[0];
}

export async function findActiveDuplicate(input: {
  title: string;
  city: string;
  country: string;
  company: string;
  excludeId?: number;
}): Promise<number | null> {
  const rows = input.excludeId
    ? await sql<{ id: number }>(
        `select id from job_ads
         where active = true and lower(title) = lower($1) and lower(city) = lower($2)
           and lower(country) = lower($3) and lower(client_company) = lower($4) and id <> $5
         limit 1`,
        [input.title, input.city, input.country, input.company, input.excludeId],
      )
    : await sql<{ id: number }>(
        `select id from job_ads
         where active = true and lower(title) = lower($1) and lower(city) = lower($2)
           and lower(country) = lower($3) and lower(client_company) = lower($4)
         limit 1`,
        [input.title, input.city, input.country, input.company],
      );
  return rows[0]?.id ?? null;
}
