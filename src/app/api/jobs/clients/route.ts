import { NextResponse } from "next/server";
import { isOwner } from "@/lib/admin";
import { sql } from "@/lib/db";

export async function GET(request: Request) {
  if (!(await isOwner())) {
    return NextResponse.json({ error: "Nicht berechtigt." }, { status: 401 });
  }
  const company = new URL(request.url).searchParams.get("company")?.trim() ?? "";
  const companies = await sql<{ id: number; name: string }>(
    "select id, name from client_companies order by name",
  );
  const contacts = company
    ? await sql<{
        id: number;
        first_name: string;
        last_name: string;
        profession: string;
        email: string;
        phone: string;
      }>(
        `select c.id, c.first_name, c.last_name, c.profession, c.email, c.phone
         from client_contacts c
         join client_companies co on co.id = c.company_id
         where lower(co.name) = lower($1)
         order by c.last_name, c.first_name`,
        [company],
      )
    : [];
  return NextResponse.json({ companies, contacts });
}
