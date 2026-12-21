import { NextResponse } from "next/server";
import { loadProfile } from "@/lib/profile";
import { getSessionUser } from "@/lib/session";
import { sql } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/origin";

function clean(value: unknown, max = 200): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function GET() {
  const user = await getSessionUser();
  if (!user?.confirmed) {
    return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  }
  return NextResponse.json(await loadProfile(user.id, user.email));
}

export async function PUT(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 403 });
  }
  const user = await getSessionUser();
  if (!user?.confirmed) {
    return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  }
  const body = (await request.json()) as {
    section?: string;
    profile?: Record<string, unknown>;
    experience?: Record<string, unknown>[];
    education?: Record<string, unknown>[];
    training?: Record<string, unknown>[];
    languages?: Record<string, unknown>[];
    skills?: Record<string, unknown>[];
  };

  if (body.section === "personal") {
    const p = body.profile ?? {};
    const profession = clean(p.profession);
    const gender = clean(p.gender, 40);
    const firstName = clean(p.firstName, 80);
    const lastName = clean(p.lastName, 80);
    const birthDate = clean(p.birthDate, 20);
    const nationality = clean(p.nationality, 80);
    const availableFrom = clean(p.availableFrom, 20);
    if (!profession || !gender || !firstName || !lastName || !birthDate || !nationality || !availableFrom) {
      return NextResponse.json({ error: "Bitte füllen Sie alle Pflichtfelder aus." }, { status: 400 });
    }
    await sql(
      `update profiles set academic_title=$1, profession=$2, gender=$3, first_name=$4, last_name=$5,
       birth_date=$6, nationality=$7, available_from=$8, description=$9 where user_id=$10`,
      [
        clean(p.academicTitle, 80),
        profession,
        gender,
        firstName,
        lastName,
        birthDate,
        nationality,
        availableFrom,
        clean(p.description, 4000),
        user.id,
      ],
    );
  } else if (body.section === "contact") {
    const p = body.profile ?? {};
    const country = clean(p.country, 80);
    const street = clean(p.street, 160);
    const district = clean(p.district, 120);
    const postalCode = clean(p.postalCode, 20);
    const city = clean(p.city, 80);
    const phone = clean(p.phone, 40);
    const email = clean(p.email, 160).toLowerCase();
    if (!country || !street || !district || !postalCode || !city || !phone || !email) {
      return NextResponse.json({ error: "Bitte füllen Sie alle Pflichtfelder aus." }, { status: 400 });
    }
    if (email !== user.email) {
      const taken = await sql("select id from users where email = $1 and id <> $2", [email, user.id]);
      if (taken[0]) {
        return NextResponse.json({ error: "Diese E-Mail-Adresse gehört bereits zu einem anderen Konto." }, { status: 409 });
      }
      await sql("update users set email = $1, email_confirmed_at = null where id = $2", [email, user.id]);
    }
    await sql(
      `update profiles set country=$1, street=$2, district=$3, postal_code=$4, city=$5,
       phone=$6, phone_alt=$7, website=$8 where user_id=$9`,
      [country, street, district, postalCode, city, phone, clean(p.phoneAlt, 40), clean(p.website, 200), user.id],
    );
  } else if (body.section === "rubrics") {
    await sql("delete from profile_experience where user_id = $1", [user.id]);
    await sql("delete from profile_education where user_id = $1", [user.id]);
    await sql("delete from profile_training where user_id = $1", [user.id]);
    await sql("delete from profile_languages where user_id = $1", [user.id]);
    await sql("delete from profile_skills where user_id = $1", [user.id]);
    for (const row of body.experience ?? []) {
      const employer = clean(row.employer);
      const position = clean(row.position);
      const description = clean(row.description, 2000);
      if (!employer && !position && !description) continue;
      await sql(
        `insert into profile_experience (user_id, date_from, date_to, employer, position, description)
         values ($1,$2,$3,$4,$5,$6)`,
        [user.id, clean(row.dateFrom, 40), clean(row.dateTo, 40), employer, position, description],
      );
    }
    for (const row of body.education ?? []) {
      const institution = clean(row.institution);
      const diploma = clean(row.diploma);
      if (!institution && !diploma) continue;
      await sql(
        `insert into profile_education (user_id, date_from, date_to, institution, diploma, description)
         values ($1,$2,$3,$4,$5,$6)`,
        [user.id, clean(row.dateFrom, 40), clean(row.dateTo, 40), institution, diploma, clean(row.description, 2000)],
      );
    }
    for (const row of body.training ?? []) {
      const title = clean(row.title);
      if (!title) continue;
      await sql(
        `insert into profile_training (user_id, trained_on, title, provider, description)
         values ($1,$2,$3,$4,$5)`,
        [user.id, clean(row.trainedOn, 40), title, clean(row.provider), clean(row.description, 2000)],
      );
    }
    for (const row of body.languages ?? []) {
      const language = clean(row.language, 80);
      if (!language) continue;
      await sql(
        "insert into profile_languages (user_id, language, level) values ($1,$2,$3)",
        [user.id, language, clean(row.level, 40)],
      );
    }
    const skillNames: string[] = [];
    for (const row of body.skills ?? []) {
      const name = clean(row.name, 120);
      if (!name) continue;
      skillNames.push(name);
      const kind = ["skill", "tool", "soft"].includes(String(row.kind)) ? String(row.kind) : "skill";
      await sql(
        "insert into profile_skills (user_id, name, kind, years) values ($1,$2,$3,$4)",
        [user.id, name, kind, clean(row.years, 10)],
      );
    }
    if (skillNames.length) {
      await sql("update profiles set description = $1 where user_id = $2", [
        skillNames.join(", "),
        user.id,
      ]);
    }
  } else {
    return NextResponse.json({ error: "Unbekannter Bereich." }, { status: 400 });
  }

  return NextResponse.json(await loadProfile(user.id, user.email));
}
