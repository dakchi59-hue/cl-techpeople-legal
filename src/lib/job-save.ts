import { generateScreeningQuestions } from "@/lib/job-ai";
import {
  COMPANY_NAME,
  buildReference,
  contactFromProfile,
  missingContactMessage,
  publicSummary,
  type JobContact,
  type JobWizardInput,
} from "@/lib/job-wizard";
import { findActiveDuplicate } from "@/lib/jobs-db";
import { loadProfile } from "@/lib/profile";
import { sql } from "@/lib/db";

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
      `insert into job_screening_questions (job_id, question, kind, choices, active, required, fail_on_no, sort_order)
       values ($1,$2,$3,$4,true,true,false,$5)`,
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
  admin: { id: number; email: string },
  jobId?: number,
): Promise<{ id: number } | { error: string }> {
  const bundle = await loadProfile(admin.id, admin.email);
  const contact: JobContact = contactFromProfile(bundle.profile);
  const missing = missingContactMessage(contact);
  if (missing) return { error: missing };

  const duplicate = await findActiveDuplicate({
    title: input.title,
    city: input.city,
    country: input.country,
    company: COMPANY_NAME,
    excludeId: jobId,
  });
  if (duplicate) {
    return { error: "Es gibt bereits eine aktive Anzeige mit diesem Titel und Ort." };
  }
  const location = [input.city, input.country].filter(Boolean).join(", ");
  const summary = publicSummary(input.description);
  const reference = buildReference(input.title, admin.email);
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
    COMPANY_NAME,
    "",
    "",
    "",
    "",
    "",
    input.mission,
    input.profile,
    input.brandMode,
    contact.firstName,
    contact.lastName,
    contact.profession,
    contact.email,
    contact.phone,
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
