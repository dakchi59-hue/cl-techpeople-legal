import { extractCvText, parseCvText } from "@/lib/cv-parse";
import { sql } from "@/lib/db";

export async function applyCvParse(userId: number, filename: string, bytes: Buffer) {
  const text = await extractCvText(filename, bytes);
  const result = await parseCvText(text);
  const { parsed } = result;

  await sql("delete from profile_experience where user_id = $1", [userId]);
  await sql("delete from profile_education where user_id = $1", [userId]);
  await sql("delete from profile_training where user_id = $1", [userId]);
  await sql("delete from profile_languages where user_id = $1", [userId]);
  if (parsed.skills.length) {
    await sql("delete from profile_skills where user_id = $1", [userId]);
  }

  for (const row of parsed.experience) {
    await sql(
      `insert into profile_experience (user_id, date_from, date_to, employer, position, description)
       values ($1,$2,$3,$4,$5,$6)`,
      [userId, row.dateFrom ?? "", row.dateTo ?? "", row.employer ?? "", row.position ?? "", row.description ?? ""],
    );
  }
  for (const row of parsed.education) {
    await sql(
      `insert into profile_education (user_id, date_from, date_to, institution, diploma, description)
       values ($1,$2,$3,$4,$5,$6)`,
      [userId, row.dateFrom ?? "", row.dateTo ?? "", row.institution ?? "", row.diploma ?? "", row.description ?? ""],
    );
  }
  for (const row of parsed.training) {
    await sql(
      `insert into profile_training (user_id, trained_on, title, provider, description)
       values ($1,$2,$3,$4,$5)`,
      [userId, row.trainedOn ?? "", row.title ?? "", row.provider ?? "", row.description ?? ""],
    );
  }
  for (const row of parsed.languages) {
    if (!row.language) continue;
    await sql(
      "insert into profile_languages (user_id, language, level) values ($1,$2,$3)",
      [userId, row.language, row.level ?? ""],
    );
  }
  if (parsed.skills.length) {
    for (const row of parsed.skills) {
      if (!row.name) continue;
      await sql(
        "insert into profile_skills (user_id, name, kind, years) values ($1,$2,$3,$4)",
        [userId, row.name, row.kind || "skill", row.years ?? ""],
      );
    }
    await sql("update profiles set description = $1 where user_id = $2", [
      parsed.skills.map((item) => item.name).filter(Boolean).join(", "),
      userId,
    ]);
  }

  const current = await sql<{ profession: string }>(
    "select profession from profiles where user_id = $1",
    [userId],
  );
  if (parsed.profession && !current[0]?.profession) {
    await sql("update profiles set profession = $1 where user_id = $2", [
      parsed.profession,
      userId,
    ]);
  }
  await sql("update profiles set cv_parse_note = $1 where user_id = $2", [
    result.note,
    userId,
  ]);
  return result.note;
}
