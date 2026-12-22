import { AI_PROVIDERS, aiProviderPreset } from "@/lib/ai-providers";
import { IMAGE_PROVIDERS, imageProviderPreset } from "@/lib/image-providers";
import { readSecret } from "@/lib/platform-settings";

export type ProviderLookup = {
  baseUrl: string;
  model: string;
  lookedUp: boolean;
  message: string;
};

type ListedModel = {
  id: string;
  created: number;
  shutdownDate: string;
};

const LOOKUP_FAILED =
  "Die aktuellen Anbieterdaten konnten nicht geladen werden. Basis-URL und Modell bleiben auf den Standardwerten.";
const LOOKUP_NO_KEY =
  "Kein gespeicherter Schlüssel. Basis-URL und Modell bleiben auf den Standardwerten.";
const LOOKUP_OK = "Aktuelle Basis-URL und Modell vom Anbieter übernommen.";

function defaultsFor(service: "ai_text" | "images", provider: string): { baseUrl: string; model: string } | null {
  if (service === "ai_text") {
    const preset = aiProviderPreset(provider);
    return preset ? { baseUrl: preset.baseUrl, model: preset.model } : null;
  }
  if (provider !== "openai" && provider !== "gemini") return null;
  const preset = imageProviderPreset(provider);
  return preset ? { baseUrl: preset.baseUrl, model: preset.model } : null;
}

function datedSnapshot(id: string): boolean {
  return /-\d{4}-\d{2}-\d{2}$/.test(id);
}

function stillAvailable(item: ListedModel): boolean {
  if (!item.shutdownDate) return true;
  const shutdown = Date.parse(item.shutdownDate);
  return !Number.isFinite(shutdown) || shutdown > Date.now();
}

function newest(items: ListedModel[]): string {
  const ranked = [...items].sort((a, b) => {
    if (a.created !== b.created) return b.created - a.created;
    return a.id.localeCompare(b.id);
  });
  return ranked[0]?.id ?? "";
}

function pickOpenAiImageModel(models: ListedModel[]): string {
  const usable = models.filter((item) => stillAvailable(item) && /^(gpt-image|dall-e|chatgpt-image)/.test(item.id));
  const aliases = usable.filter((item) => !datedSnapshot(item.id) && !item.id.includes("mini"));
  return newest(aliases.length ? aliases : usable);
}

function pickOpenAiTextModel(models: ListedModel[]): string {
  const usable = models.filter((item) => {
    if (!stillAvailable(item) || datedSnapshot(item.id)) return false;
    if (/(audio|realtime|tts|whisper|embed|moderation|transcribe|search|image|dall-e|instruct)/.test(item.id)) {
      return false;
    }
    return /^(gpt-|o[1-9]|chatgpt-)/.test(item.id);
  });
  return newest(usable);
}

function pickGroqTextModel(models: ListedModel[]): string {
  const usable = models.filter((item) => {
    if (!stillAvailable(item)) return false;
    return !/(whisper|guard|orpheus|tts|embed|speech)/.test(item.id);
  });
  const preferred = usable.find((item) => item.id === AI_PROVIDERS.groq.model);
  if (preferred && usable.every((item) => item.created <= preferred.created)) return preferred.id;
  return newest(usable) || preferred?.id || "";
}

function geminiImageRank(id: string): number {
  if (id.includes("nano-banana")) return 3;
  if (id.includes("flash-image") || id.includes("pro-image") || id.endsWith("-image")) return 2;
  if (id.includes("imagen")) return 1;
  return 0;
}

function pickGeminiImageModel(ids: string[]): string {
  const ranked = ids
    .filter((id) => geminiImageRank(id) > 0)
    .sort((a, b) => {
      const rank = geminiImageRank(b) - geminiImageRank(a);
      if (rank !== 0) return rank;
      return b.localeCompare(a, undefined, { numeric: true });
    });
  return ranked[0] ?? "";
}

async function readJson(url: string, headers: Record<string, string>): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(url, { headers, signal: controller.signal, cache: "no-store" });
    if (!response.ok) throw new Error("lookup failed");
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

function openAiModels(payload: unknown): ListedModel[] {
  const data = payload && typeof payload === "object" && Array.isArray((payload as { data?: unknown }).data)
    ? ((payload as { data: { id?: string; created?: number; shutdown_date?: string | null }[] }).data)
    : [];
  return data
    .filter((item) => typeof item.id === "string" && item.id)
    .map((item) => ({
      id: String(item.id),
      created: Number(item.created) || 0,
      shutdownDate: typeof item.shutdown_date === "string" ? item.shutdown_date : "",
    }));
}

async function lookupOpenAi(apiKey: string, kind: "text" | "image"): Promise<{ baseUrl: string; model: string }> {
  const baseUrl = kind === "image" ? IMAGE_PROVIDERS.openai.baseUrl : AI_PROVIDERS.openai.baseUrl;
  const payload = await readJson(`${baseUrl}/models`, {
    Authorization: `Bearer ${apiKey}`,
    Accept: "application/json",
  });
  const models = openAiModels(payload);
  const model = kind === "image" ? pickOpenAiImageModel(models) : pickOpenAiTextModel(models);
  if (!model) throw new Error("no model");
  return { baseUrl, model };
}

async function lookupGroq(apiKey: string): Promise<{ baseUrl: string; model: string }> {
  const baseUrl = AI_PROVIDERS.groq.baseUrl;
  const payload = await readJson(`${baseUrl}/models`, {
    Authorization: `Bearer ${apiKey}`,
    Accept: "application/json",
  });
  const model = pickGroqTextModel(openAiModels(payload));
  if (!model) throw new Error("no model");
  return { baseUrl, model };
}

async function lookupGemini(apiKey: string): Promise<{ baseUrl: string; model: string }> {
  const baseUrl = IMAGE_PROVIDERS.gemini.baseUrl;
  const ids: string[] = [];
  let pageToken = "";
  for (let page = 0; page < 5; page += 1) {
    const params = new URLSearchParams({ pageSize: "1000" });
    if (pageToken) params.set("pageToken", pageToken);
    const payload = (await readJson(`${baseUrl}/models?${params}`, {
      "x-goog-api-key": apiKey,
      Accept: "application/json",
    })) as {
      models?: { name?: string; supportedGenerationMethods?: string[] }[];
      nextPageToken?: string;
    };
    for (const item of payload.models ?? []) {
      const methods = item.supportedGenerationMethods ?? [];
      if (!methods.includes("generateContent")) continue;
      const id = String(item.name || "").replace(/^models\//, "");
      if (id) ids.push(id);
    }
    pageToken = payload.nextPageToken || "";
    if (!pageToken) break;
  }
  const model = pickGeminiImageModel(ids);
  if (!model) throw new Error("no model");
  return { baseUrl, model };
}

export async function lookupProviderSetup(input: {
  service: "ai_text" | "images";
  provider: string;
  typedKey?: string;
}): Promise<ProviderLookup> {
  const provider = input.provider.trim().toLowerCase();
  const defaults = defaultsFor(input.service, provider);
  if (!defaults) {
    return { baseUrl: "", model: "", lookedUp: false, message: LOOKUP_FAILED };
  }
  const saved =
    input.service === "images"
      ? await readSecret("images", "image_api_key")
      : await readSecret("ai_text", "api_key");
  const apiKey = (input.typedKey || "").trim() || saved;
  if (!apiKey) {
    return { ...defaults, lookedUp: false, message: LOOKUP_NO_KEY };
  }
  try {
    const live =
      input.service === "ai_text" && provider === "groq"
        ? await lookupGroq(apiKey)
        : input.service === "images" && provider === "gemini"
          ? await lookupGemini(apiKey)
          : await lookupOpenAi(apiKey, input.service === "images" ? "image" : "text");
    return { ...live, lookedUp: true, message: LOOKUP_OK };
  } catch {
    return { ...defaults, lookedUp: false, message: LOOKUP_FAILED };
  }
}
