export const AI_PROVIDERS = {
  openai: {
    id: "openai",
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
  },
  groq: {
    id: "groq",
    label: "Groq",
    baseUrl: "https://api.groq.com/openai/v1",
    model: "openai/gpt-oss-120b",
  },
} as const;

export type AiProviderId = keyof typeof AI_PROVIDERS;

export function normalizeAiProvider(value: string): string {
  return value.trim().toLowerCase();
}

export function aiProviderPreset(provider: string) {
  const id = normalizeAiProvider(provider);
  return id in AI_PROVIDERS ? AI_PROVIDERS[id as AiProviderId] : null;
}

export function normalizeAiBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

export function resolveAiBaseUrl(provider: string, savedUrl: string): string {
  const preset = aiProviderPreset(provider);
  if (preset) return preset.baseUrl;
  return normalizeAiBaseUrl(savedUrl) || AI_PROVIDERS.openai.baseUrl;
}

export function redactAiSecrets(message: string, apiKey = ""): string {
  let text = message;
  if (apiKey) text = text.split(apiKey).join("[redacted]");
  return text
    .replace(/Bearer\s+\S+/gi, "Bearer [redacted]")
    .replace(/\b(?:sk|gsk)_[A-Za-z0-9_-]+\b/g, "[redacted]")
    .replace(/\bsk-[A-Za-z0-9_-]+\b/g, "[redacted]");
}

export function formatAiProviderError(status: number, body: string, apiKey = ""): string {
  const trimmed = body.trim();
  let detail = trimmed;
  try {
    const parsed = JSON.parse(trimmed) as {
      error?: { message?: string } | string;
      message?: string;
    };
    if (typeof parsed.error === "string" && parsed.error.trim()) detail = parsed.error.trim();
    else if (parsed.error && typeof parsed.error === "object" && parsed.error.message?.trim()) {
      detail = parsed.error.message.trim();
    } else if (parsed.message?.trim()) {
      detail = parsed.message.trim();
    }
  } catch {
    // Keep the raw provider body when it is not JSON.
  }
  const safe = redactAiSecrets(detail || "Keine Fehlermeldung vom Anbieter.", apiKey).slice(0, 500);
  return `KI-Anbieter antwortete mit Status ${status}: ${safe}`;
}
