import { sql } from "@/lib/db";
import { contentDefaults } from "@/lib/content-defaults";

export async function getContentMap(): Promise<Record<string, string>> {
  const rows = await sql<{ key: string; value: string }>(
    "select key, value from page_texts",
  );
  const map = { ...contentDefaults };
  for (const row of rows) {
    map[row.key] = row.value;
  }
  return map;
}

export async function getText(key: string): Promise<string> {
  const rows = await sql<{ value: string }>(
    "select value from page_texts where key = $1",
    [key],
  );
  return rows[0]?.value ?? contentDefaults[key] ?? "";
}

export async function saveText(key: string, value: string): Promise<void> {
  await sql(
    `insert into page_texts (key, value, updated_at)
     values ($1, $2, now())
     on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [key, value],
  );
}
