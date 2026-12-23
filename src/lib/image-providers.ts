export const IMAGE_PROVIDERS = {
  auto: {
    id: "auto",
    label: "Automatisch",
    baseUrl: "",
    model: "",
  },
  openai: {
    id: "openai",
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-image-2.6-flare",
  },
  gemini: {
    id: "gemini",
    label: "Gemini / Nano Banana",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta",
    model: "gemini-nano-banana-3",
  },
  generic: {
    id: "generic",
    label: "Anderer Bilddienst",
    baseUrl: "",
    model: "",
  },
  pollinations: {
    id: "pollinations",
    label: "Pollinations",
    baseUrl: "https://image.pollinations.ai/prompt",
    model: "flux",
  },
} as const;

export type ImageProviderId = keyof typeof IMAGE_PROVIDERS;

export function normalizeImageProvider(value: string): string {
  const id = value.trim().toLowerCase();
  if (id === "nano-banana" || id === "nanobanana" || id === "google") return "gemini";
  if (id === "other" || id === "custom") return "generic";
  return id;
}

export function imageProviderPreset(provider: string) {
  const id = normalizeImageProvider(provider);
  return id in IMAGE_PROVIDERS ? IMAGE_PROVIDERS[id as ImageProviderId] : null;
}

export function resolveImageProvider(provider: string, baseUrl: string, model: string): ImageProviderId {
  const id = normalizeImageProvider(provider);
  if (id === "openai" || id === "gemini" || id === "generic" || id === "pollinations") return id;
  const haystack = `${baseUrl} ${model}`.toLowerCase();
  if (haystack.includes("generativelanguage.googleapis.com") || haystack.includes("gemini") || haystack.includes("nano-banana")) {
    return "gemini";
  }
  if (haystack.includes("api.openai.com") || haystack.includes("gpt-image") || haystack.includes("dall-e")) {
    return "openai";
  }
  if (haystack.includes("pollinations")) return "pollinations";
  if (baseUrl.trim()) return "generic";
  return "openai";
}
