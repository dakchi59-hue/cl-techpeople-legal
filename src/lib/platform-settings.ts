import { aiProviderPreset, normalizeAiProvider, resolveAiBaseUrl } from "@/lib/ai-providers";
import { imageProviderPreset, normalizeImageProvider } from "@/lib/image-providers";
import { sql } from "@/lib/db";
import { decryptSecret, encryptSecret, storedSecretReadable, storedSecretUnreadable } from "@/lib/secret-box";

export const BUILTIN_SERVICES = ["meta", "apollo", "ai_text", "images", "videos"] as const;
export type BuiltinService = (typeof BUILTIN_SERVICES)[number];

const SECRET_FIELDS: Record<BuiltinService, string[]> = {
  meta: ["app_secret", "access_token", "user_access_token"],
  apollo: ["api_key"],
  ai_text: ["api_key"],
  images: ["image_api_key", "image_pollinations_key"],
  videos: ["api_key"],
};

const DEFAULTS: Record<BuiltinService, Record<string, string | number | boolean>> = {
  meta: {
    enabled: false,
    api_version: "v21.0",
    app_id: "",
    ad_account_id: "",
    page_id: "",
    privacy_policy_url: "",
    instagram_actor_id: "",
    daily_budget_eur: 10,
    bid_amount_eur: 0,
    countries: "DE",
    publish_status: "PAUSED",
    facebook_positions: "feed",
    instagram_positions: "stream",
    use_auto_bid: true,
    campaign_days: 7,
    schedule_start: "",
  },
  apollo: {
    base_url: "https://api.apollo.io",
    timeout: 20,
    reveal_phone: false,
  },
  ai_text: {
    provider: "openai",
    base_url: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
    timeout: 40,
    max_tokens: 3500,
    temperature: 0.4,
  },
  images: {
    image_provider: "auto",
    image_base_url: "",
    image_model: "",
    image_size: "1024x1536",
    image_timeout: 40,
  },
  videos: {
    provider: "",
    base_url: "",
    timeout: 40,
    notes: "",
  },
};

type ConfigRow = {
  service: string;
  config: Record<string, unknown>;
  secrets: Record<string, string>;
};

export type PublicPlatform = {
  service: string;
  label: string;
  config: Record<string, string | number | boolean>;
  secretSet: Record<string, boolean>;
  secretUnreadable: Record<string, boolean>;
  saved: boolean;
};

export type CustomPlatformPublic = {
  id: string;
  label: string;
  baseUrl: string;
  notes: string;
  apiKeySet: boolean;
  apiKeyUnreadable: boolean;
};

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

async function loadRow(service: string): Promise<ConfigRow | null> {
  const rows = await sql<ConfigRow>(
    "select service, config, secrets from platform_configs where service = $1",
    [service],
  );
  const row = rows[0];
  if (!row) return null;
  return {
    service: row.service,
    config: asRecord(row.config),
    secrets: asRecord(row.secrets) as Record<string, string>,
  };
}

export function serviceLabel(service: string): string {
  const labels: Record<string, string> = {
    meta: "Meta",
    apollo: "Apollo",
    ai_text: "KI-Text",
    images: "Bilder",
    videos: "Videos",
  };
  return labels[service] ?? service;
}

export async function getPublicPlatform(service: BuiltinService): Promise<PublicPlatform> {
  const row = await loadRow(service);
  const config = { ...DEFAULTS[service] };
  if (row) {
    for (const [key, value] of Object.entries(row.config)) {
      if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
        config[key] = value;
      }
    }
  }
  const secretSet: Record<string, boolean> = {};
  const secretUnreadable: Record<string, boolean> = {};
  for (const field of SECRET_FIELDS[service]) {
    const stored = row?.secrets[field] ?? "";
    secretSet[field] = storedSecretReadable(stored);
    secretUnreadable[field] = storedSecretUnreadable(stored);
  }
  return {
    service,
    label: serviceLabel(service),
    config,
    secretSet,
    secretUnreadable,
    saved: Boolean(row),
  };
}

export async function listPublicPlatforms(): Promise<{
  builtin: PublicPlatform[];
  custom: CustomPlatformPublic[];
}> {
  const builtin = [];
  for (const service of BUILTIN_SERVICES) builtin.push(await getPublicPlatform(service));
  const customRows = await sql<{
    id: string;
    label: string;
    base_url: string;
    notes: string;
    api_key_encrypted: string;
  }>("select id, label, base_url, notes, api_key_encrypted from custom_platforms order by label");
  return {
    builtin,
    custom: customRows.map((row) => ({
      id: row.id,
      label: row.label,
      baseUrl: row.base_url,
      notes: row.notes,
      apiKeySet: storedSecretReadable(row.api_key_encrypted),
      apiKeyUnreadable: storedSecretUnreadable(row.api_key_encrypted),
    })),
  };
}

export async function savePlatform(
  service: BuiltinService,
  input: Record<string, unknown>,
): Promise<PublicPlatform> {
  const existing = await loadRow(service);
  const config: Record<string, string | number | boolean> = { ...DEFAULTS[service] };
  for (const key of Object.keys(DEFAULTS[service])) {
    const value = input[key];
    if (typeof DEFAULTS[service][key] === "boolean") config[key] = value === true || value === "true" || value === "on";
    else if (typeof DEFAULTS[service][key] === "number") {
      const numeric = Number(value);
      config[key] = Number.isFinite(numeric) ? numeric : DEFAULTS[service][key];
    } else if (typeof value === "string") config[key] = value.trim().slice(0, 500);
  }
  if (service === "meta") {
    config.publish_status = config.publish_status === "ACTIVE" ? "ACTIVE" : "PAUSED";
  }
  if (service === "ai_text") {
    const provider = normalizeAiProvider(String(config.provider || "openai")) || "openai";
    config.provider = provider;
    const preset = aiProviderPreset(provider);
    if (preset && !String(config.model || "").trim()) config.model = preset.model;
  }
  if (service === "images") {
    const provider = normalizeImageProvider(String(config.image_provider || "auto")) || "auto";
    config.image_provider = provider;
    const preset = imageProviderPreset(provider);
    if (preset && provider !== "auto" && provider !== "generic") {
      if (!String(config.image_base_url || "").trim()) config.image_base_url = preset.baseUrl;
      if (!String(config.image_model || "").trim()) config.image_model = preset.model;
    }
  }
  const secrets = { ...(existing?.secrets ?? {}) };
  for (const field of SECRET_FIELDS[service]) {
    const incoming = typeof input[field] === "string" ? input[field].trim() : "";
    if (incoming) {
      secrets[field] = encryptSecret(incoming);
      continue;
    }
    if (storedSecretUnreadable(secrets[field] ?? "")) {
      throw new Error("Ein gespeicherter Schlüssel kann nicht gelesen werden. Bitte geben Sie den Schlüssel erneut ein.");
    }
  }
  await sql(
    `insert into platform_configs (service, config, secrets, updated_at)
     values ($1, $2::jsonb, $3::jsonb, now())
     on conflict (service) do update set config = excluded.config, secrets = excluded.secrets, updated_at = now()`,
    [service, JSON.stringify(config), JSON.stringify(secrets)],
  );
  return getPublicPlatform(service);
}

export async function readSecret(service: BuiltinService, field: string): Promise<string> {
  const row = await loadRow(service);
  return decryptSecret(row?.secrets[field] ?? "");
}

export async function readConfig(service: BuiltinService): Promise<Record<string, string | number | boolean>> {
  return (await getPublicPlatform(service)).config;
}

export async function resolveAiTextConfig(): Promise<{
  apiKey: string;
  baseUrl: string;
  model: string;
  timeout: number;
  maxTokens: number;
  temperature: number;
} | null> {
  const config = await readConfig("ai_text");
  const stored = await readSecret("ai_text", "api_key");
  const apiKey =
    stored ||
    process.env.CL_AI_API_KEY?.trim() ||
    process.env.GROQ_API_KEY?.trim() ||
    process.env.OPENAI_API_KEY?.trim() ||
    "";
  if (!apiKey) return null;
  const groqEnv =
    !stored &&
    Boolean(process.env.GROQ_API_KEY?.trim()) &&
    !process.env.CL_AI_API_KEY &&
    !process.env.OPENAI_API_KEY;
  const provider = groqEnv ? "groq" : normalizeAiProvider(String(config.provider || "openai")) || "openai";
  const preset = aiProviderPreset(provider);
  const savedModel = String(config.model || "").trim();
  const model =
    process.env.CL_AI_MODEL?.trim() ||
    (groqEnv && (!savedModel || savedModel === "gpt-4o-mini")
      ? preset?.model
      : savedModel) ||
    preset?.model ||
    "gpt-4o-mini";
  return {
    apiKey,
    baseUrl: resolveAiBaseUrl(provider, String(config.base_url || "")),
    model,
    timeout: Number(config.timeout) || 40,
    maxTokens: Number(config.max_tokens) || 3500,
    temperature: Number(config.temperature) || 0.4,
  };
}

export async function aiTextConfigured(): Promise<boolean> {
  return Boolean(await resolveAiTextConfig());
}

export async function metaReady(): Promise<boolean> {
  const config = await readConfig("meta");
  const token = await readSecret("meta", "access_token");
  return Boolean(config.enabled) && Boolean(token) && Boolean(config.ad_account_id) && Boolean(config.page_id);
}

function slugify(label: string): string {
  return label
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || `service-${Date.now()}`;
}

export async function saveCustomPlatform(input: {
  id?: string;
  label: string;
  baseUrl: string;
  notes: string;
  apiKey: string;
}): Promise<CustomPlatformPublic> {
  const label = input.label.trim().slice(0, 120);
  if (!label) throw new Error("Bitte geben Sie einen Namen an.");
  const id = input.id?.trim() || slugify(label);
  const existing = await sql<{ api_key_encrypted: string }>(
    "select api_key_encrypted from custom_platforms where id = $1",
    [id],
  );
  const previous = existing[0]?.api_key_encrypted ?? "";
  if (!input.apiKey.trim() && storedSecretUnreadable(previous)) {
    throw new Error("Ein gespeicherter Schlüssel kann nicht gelesen werden. Bitte geben Sie den Schlüssel erneut ein.");
  }
  const encrypted = input.apiKey.trim() ? encryptSecret(input.apiKey.trim()) : previous;
  await sql(
    `insert into custom_platforms (id, label, base_url, notes, api_key_encrypted, updated_at)
     values ($1,$2,$3,$4,$5, now())
     on conflict (id) do update set label = excluded.label, base_url = excluded.base_url,
       notes = excluded.notes, api_key_encrypted = excluded.api_key_encrypted, updated_at = now()`,
    [id, label, input.baseUrl.trim().slice(0, 300), input.notes.trim().slice(0, 1000), encrypted],
  );
  return {
    id,
    label,
    baseUrl: input.baseUrl.trim(),
    notes: input.notes.trim(),
    apiKeySet: storedSecretReadable(encrypted),
    apiKeyUnreadable: storedSecretUnreadable(encrypted),
  };
}

export async function deleteCustomPlatform(id: string): Promise<void> {
  await sql("delete from custom_platforms where id = $1", [id]);
}
