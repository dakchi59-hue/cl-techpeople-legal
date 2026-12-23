import { sql } from "@/lib/db";

export type Training = {
  id: number;
  slug: string;
  title: string;
  summary: string;
  body: string;
  place: string;
  event_date: string;
  sort_order: number;
};

export type Product = {
  id: number;
  slug: string;
  title: string;
  summary: string;
  body: string;
};

const defaultTrainings = [
  {
    slug: "scrum",
    title: "Scrum-Schulungen",
    summary:
      "Praxisnahe Vermittlung der Scrum-Grundlagen, Rollen, Ereignisse und Artefakte.",
    body: "Die Schulung vermittelt Scrum-Grundlagen, Rollen, Ereignisse und Artefakte praxisnah.",
    sort_order: 1,
  },
  {
    slug: "zertifizierung",
    title: "Vorbereitung auf Scrum-Zertifizierungsprüfungen",
    summary:
      "Strukturierte und zielgerichtete Vorbereitung auf die jeweiligen Prüfungsinhalte.",
    body: "Die Vorbereitung richtet sich nach den jeweiligen Prüfungsinhalten.",
    sort_order: 2,
  },
  {
    slug: "softwaretesting",
    title: "Schulungen im Bereich Softwaretesting",
    summary:
      "Vermittlung von Grundlagen, Methoden und Best Practices für professionelles Softwaretesting.",
    body: "Die Schulung vermittelt Grundlagen, Methoden und Best Practices für professionelles Softwaretesting.",
    sort_order: 3,
  },
];

export async function ensureTrainingSeed(): Promise<void> {
  const flags = await sql<{ value: string }>(
    "select value from cms_flags where name = $1",
    ["trainings_seeded"],
  );
  if (flags[0]) return;
  for (const item of defaultTrainings) {
    await sql(
      `insert into trainings (slug, title, summary, body, sort_order)
       values ($1, $2, $3, $4, $5)
       on conflict (slug) do nothing`,
      [item.slug, item.title, item.summary, item.body, item.sort_order],
    );
  }
  await sql(
    "insert into cms_flags (name, value) values ($1, $2) on conflict (name) do nothing",
    ["trainings_seeded", "1"],
  );
}

export async function listTrainings(): Promise<Training[]> {
  await ensureTrainingSeed();
  return sql<Training>(
    "select id, slug, title, summary, body, place, event_date, sort_order from trainings order by sort_order, id",
  );
}

export async function getTraining(slug: string): Promise<Training | undefined> {
  await ensureTrainingSeed();
  const rows = await sql<Training>(
    "select id, slug, title, summary, body, place, event_date, sort_order from trainings where slug = $1",
    [slug],
  );
  return rows[0];
}

export async function getTrainingById(id: number): Promise<Training | undefined> {
  await ensureTrainingSeed();
  const rows = await sql<Training>(
    "select id, slug, title, summary, body, place, event_date, sort_order from trainings where id = $1",
    [id],
  );
  return rows[0];
}

export async function getProductById(id: number): Promise<Product | undefined> {
  const rows = await sql<Product>(
    "select id, slug, title, summary, body from products where id = $1",
    [id],
  );
  return rows[0];
}

export async function listProducts(): Promise<Product[]> {
  return sql<Product>(
    "select id, slug, title, summary, body from products order by id",
  );
}

export async function getProduct(slug: string): Promise<Product | undefined> {
  const rows = await sql<Product>(
    "select id, slug, title, summary, body from products where slug = $1",
    [slug],
  );
  return rows[0];
}

export async function uniqueSlug(
  table: "trainings" | "products",
  base: string,
  excludeId?: number,
): Promise<string> {
  const root = slugify(base) || `${table.slice(0, -1)}-${crypto.randomUUID().slice(0, 8)}`;
  let candidate = root;
  let n = 2;
  while (true) {
    const rows =
      table === "trainings"
        ? excludeId
          ? await sql<{ id: number }>(
              "select id from trainings where slug = $1 and id <> $2",
              [candidate, excludeId],
            )
          : await sql<{ id: number }>(
              "select id from trainings where slug = $1",
              [candidate],
            )
        : excludeId
          ? await sql<{ id: number }>(
              "select id from products where slug = $1 and id <> $2",
              [candidate, excludeId],
            )
          : await sql<{ id: number }>(
              "select id from products where slug = $1",
              [candidate],
            );
    if (!rows[0]) return candidate;
    candidate = `${root}-${n}`;
    n += 1;
  }
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}
