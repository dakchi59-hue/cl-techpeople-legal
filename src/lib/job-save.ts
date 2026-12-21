import { generateScreeningQuestions } from "@/lib/job-ai";
import { buildReference, publicSummary, type JobWizardInput } from "@/lib/job-wizard";
import { findActiveDuplicate } from "@/lib/jobs-db";
import { sql } from "@/lib/db";

async function upsertClient(input: JobWizardInput): Promise<void> {
  const companies = await sql<{ id: number }>(
    `insert into client_companies (name) values ($1)
     on conflict (name) do update set name = excluded.name
     returning id`,
    [input.clientCompany],
  );
  const companyId = companies[0]?.id;
  if (!companyId) return;
  const existing = await sql<{ id: number }>(
    "select id from client_contacts where company_id = $1 and lower(email) = lower($2)",
    [companyId, input.clientEmail],
  );
  if (existing[0]) {
    await sql(
      `update client_contacts set first_name=$1, last_name=$2, profession=$3, phone=$4 where id=$5`,
      [input.clientFirstName, input.clientLastName, input.clientProfession, input.clientPhone, existing[0].id],
    );
    return;
  }
  await sql(
    `insert into client_contacts (company_id, first_name, last_name, profession, email, phone)
     values ($1,$2,$3,$4,$5,$6)`,
    [companyId, input.clientFirstName, input.clientLastName, input.clientProfession, input.clientEmail, input.clientPhone],
  );
}

async function replaceScreening(jobId: number, input: JobWizardInput): Promise<void> {
  const questions = await generateScreeningQuestions({
    title: input.title,
    city: input.city,
    description: input.description,
    mission: input.mission,
    profile: input.profile,
  });
  await sql("delete from job_screening_questions where job_id = $1", [jobId]);
  for (const [index, question] of questions.entries()) {
    await sql(
      `insert into job_screening_questions (job_id, question, kind, choices, active, sort_order)
       values ($1,$2,$3,$4,true,$5)`,
      [jobId, question.question, question.kind, question.choices, index + 1],
    );
  }
  await sql(
    `insert into job_screening_meta (job_id, confirmed_at) values ($1, null)
     on conflict (job_id) do update set confirmed_at = null`,
    [jobId],
  );
}

export async function saveJobAd(
  input: JobWizardInput,
  adminEmail: string,
  jobId?: number,
): Promise<{ id: number } | { error: string }> {
  const duplicate = await findActiveDuplicate({
    title: input.title,
    city: input.city,
    country: input.country,
    company: input.clientCompany,
    excludeId: jobId,
  });
  if (duplicate) {
    return { error: "Es gibt bereits eine aktive Anzeige mit diesem Titel, Ort und Unternehmen." };
  }
  await upsertClient(input);
  const location = [input.city, input.country].filter(Boolean).join(", ");
  const summary = publicSummary(input.description);
  const reference = buildReference(input.title, adminEmail);
  const values = [
    input.title,
    location,
    input.scheduleType,
    input.contractType,
    summary,
    input.description,
    input.contractType,
    input.country,
    input.city,
    input.remote,
    input.remoteScope,
    input.clientCompany,
    input.clientFirstName,
    input.clientLastName,
    input.clientProfession,
    input.clientEmail,
    input.clientPhone,
    input.mission,
    input.profile,
    input.brandMode,
    input.contactFirstName,
    input.contactLastName,
    input.contactProfession,
    input.contactEmail,
    input.contactPhone,
    reference,
  ];

  let id = jobId;
  if (id) {
    await sql(
      `update job_ads set title=$1, location=$2, employment_type=$3, focus=$4, summary=$5, description=$6,
        contract_type=$7, country=$8, city=$9, remote=$10, remote_scope=$11, client_company=$12,
        client_first_name=$13, client_last_name=$14, client_profession=$15, client_email=$16, client_phone=$17,
        mission=$18, profile=$19, brand_mode=$20, contact_first_name=$21, contact_last_name=$22,
        contact_profession=$23, contact_email=$24, contact_phone=$25, reference=$26, active=true, updated_at=now()
       where id=$27`,
      [...values, id],
    );
  } else {
    const rows = await sql<{ id: number }>(
      `insert into job_ads (
        title, location, employment_type, focus, summary, description, contract_type, country, city,
        remote, remote_scope, client_company, client_first_name, client_last_name, client_profession,
        client_email, client_phone, mission, profile, brand_mode, contact_first_name, contact_last_name,
        contact_profession, contact_email, contact_phone, reference, active
      ) values (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,true
      ) returning id`,
      values,
    );
    id = rows[0]?.id;
  }
  if (!id) return { error: "Die Anzeige konnte nicht gespeichert werden." };
  await replaceScreening(id, input);
  return { id };
}
