import { formatAiProviderError, redactAiSecrets } from "@/lib/ai-providers";
import { resolveAiTextConfig } from "@/lib/platform-settings";

export type JobTexts = {
  description: string;
  mission: string;
  profile: string;
  feedback: string;
};

export type ScreeningQuestion = {
  question: string;
  kind: "yes_no" | "text" | "choice";
  choices: string;
};

export type SocialPackage = {
  metaPrimary: string;
  metaHeadline: string;
  metaCta: string;
  tiktokHook: string;
  tiktokScript: string;
  tiktokCaption: string;
  tiktokHashtags: string;
  feedback: string;
};

async function chatJson(system: string, user: string, temperature: number): Promise<Record<string, unknown>> {
  const config = await resolveAiTextConfig();
  if (!config) {
    throw new Error("KI ist nicht eingerichtet.");
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeout * 1000);
  try {
    const response = await fetch(`${config.baseUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: config.model,
        temperature,
        max_tokens: config.maxTokens,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
      signal: controller.signal,
    });
    const raw = await response.text();
    if (!response.ok) {
      throw new Error(formatAiProviderError(response.status, raw, config.apiKey));
    }
    let data: { choices?: { message?: { content?: string } }[] };
    try {
      data = JSON.parse(raw) as { choices?: { message?: { content?: string } }[] };
    } catch {
      throw new Error(
        formatAiProviderError(response.status, "Die Anbieterantwort war kein gültiges JSON.", config.apiKey),
      );
    }
    const content = data.choices?.[0]?.message?.content ?? "";
    try {
      return JSON.parse(content) as Record<string, unknown>;
    } catch {
      throw new Error("Die KI-Antwort enthielt kein gültiges JSON.");
    }
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("Die KI-Anfrage hat das Zeitlimit überschritten.");
    }
    if (error instanceof Error) {
      throw new Error(redactAiSecrets(error.message, config.apiKey));
    }
    throw new Error("Die KI-Anfrage ist fehlgeschlagen.");
  } finally {
    clearTimeout(timer);
  }
}

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function generateJobTexts(facts: Record<string, string>, instruction: string): Promise<JobTexts> {
  if (!facts.title) throw new Error("Für die KI ist ein Titel erforderlich.");
  const parsed = await chatJson(
    "Du schreibst deutsche Stellenanzeigen. Erfinde kein Gehalt und keine Zusatzleistungen. Antworte als JSON mit description, mission, profile und feedback.",
    JSON.stringify({ facts, instruction }),
    0.4,
  );
  return {
    description: text(parsed.description, 8000),
    mission: text(parsed.mission, 8000),
    profile: text(parsed.profile, 8000),
    feedback: text(parsed.feedback, 1000),
  };
}

export async function reviseJobTexts(
  facts: Record<string, string>,
  current: { description: string; mission: string; profile: string },
  instruction: string,
): Promise<JobTexts> {
  if (!instruction.trim()) throw new Error("Bitte geben Sie eine Anweisung für die Überarbeitung an.");
  if (!current.description && !current.mission && !current.profile) {
    throw new Error("Es gibt noch keinen Text zum Überarbeiten.");
  }
  const parsed = await chatJson(
    "Überarbeite die deutschen Anzeigentexte nach der Anweisung. Erfinde kein Gehalt. Antworte als JSON mit description, mission, profile und feedback nur zur letzten Anweisung.",
    JSON.stringify({ facts, current, instruction }),
    0.3,
  );
  return {
    description: text(parsed.description, 8000) || current.description,
    mission: text(parsed.mission, 8000) || current.mission,
    profile: text(parsed.profile, 8000) || current.profile,
    feedback: text(parsed.feedback, 1000),
  };
}

export function fallbackScreeningQuestions(title: string): ScreeningQuestion[] {
  return [
    {
      question: `Erfüllen Sie die wesentlichen Anforderungen der Stelle „${title}“?`,
      kind: "yes_no",
      choices: "",
    },
    {
      question: "Können Sie am genannten Arbeitsort oder im angegebenen Remote-Umfang arbeiten?",
      kind: "yes_no",
      choices: "",
    },
  ];
}

export async function generateScreeningQuestions(input: {
  title: string;
  city: string;
  description: string;
  mission: string;
  profile: string;
}): Promise<ScreeningQuestion[]> {
  try {
    const parsed = await chatJson(
      "Erstelle 5 bis 8 deutsche Screening-Fragen. Antworte als JSON mit questions: [{question, kind, choices}]. kind ist yes_no, text oder choice. choices ist bei choice eine kommagetrennte Liste, sonst leer.",
      JSON.stringify(input),
      0.3,
    );
    const raw = Array.isArray(parsed.questions) ? parsed.questions : [];
    const questions = raw
      .map((item) => {
        const row = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
        const kind = row.kind === "text" || row.kind === "choice" ? row.kind : "yes_no";
        return {
          question: text(row.question, 400),
          kind,
          choices: text(row.choices, 400),
        } satisfies ScreeningQuestion;
      })
      .filter((item) => item.question)
      .slice(0, 8);
    if (questions.length >= 1) return questions;
  } catch {
    // Fallback below when AI is missing or the call fails.
  }
  return fallbackScreeningQuestions(input.title);
}

export async function generateSocialPackage(input: Record<string, string>): Promise<SocialPackage> {
  const parsed = await chatJson(
    "Erstelle Social-Media-Texte für eine Stellenanzeige. Meta gilt gemeinsam für Facebook und Instagram. TikTok ist nur Text zum Kopieren. Antworte als JSON mit metaPrimary, metaHeadline, metaCta, tiktokHook, tiktokScript, tiktokCaption, tiktokHashtags, feedback.",
    JSON.stringify(input),
    0.4,
  );
  return {
    metaPrimary: text(parsed.metaPrimary, 2000),
    metaHeadline: text(parsed.metaHeadline, 200),
    metaCta: text(parsed.metaCta, 80) || "Mehr dazu",
    tiktokHook: text(parsed.tiktokHook, 300),
    tiktokScript: text(parsed.tiktokScript, 2000),
    tiktokCaption: text(parsed.tiktokCaption, 500),
    tiktokHashtags: text(parsed.tiktokHashtags, 300),
    feedback: text(parsed.feedback, 1000),
  };
}

export async function reviseSocialPackage(
  current: SocialPackage,
  instruction: string,
): Promise<SocialPackage> {
  if (!instruction.trim()) throw new Error("Bitte geben Sie eine Anweisung für die Überarbeitung an.");
  const parsed = await chatJson(
    "Überarbeite das Social-Paket nach der Anweisung. Antworte als JSON mit denselben Feldern wie zuvor.",
    JSON.stringify({ current, instruction }),
    0.3,
  );
  return {
    metaPrimary: text(parsed.metaPrimary, 2000) || current.metaPrimary,
    metaHeadline: text(parsed.metaHeadline, 200) || current.metaHeadline,
    metaCta: text(parsed.metaCta, 80) || current.metaCta,
    tiktokHook: text(parsed.tiktokHook, 300) || current.tiktokHook,
    tiktokScript: text(parsed.tiktokScript, 2000) || current.tiktokScript,
    tiktokCaption: text(parsed.tiktokCaption, 500) || current.tiktokCaption,
    tiktokHashtags: text(parsed.tiktokHashtags, 300) || current.tiktokHashtags,
    feedback: text(parsed.feedback, 1000),
  };
}

export function localLeadSvg(title: string, city: string, index: number): string {
  const safeTitle = title.replace(/[<>&]/g, "");
  const safeCity = city.replace(/[<>&]/g, "");
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
  <rect width="1080" height="1920" fill="#0c2340"/>
  <rect x="72" y="72" width="936" height="1776" rx="36" fill="#123554"/>
  <text x="120" y="280" fill="#7ddecf" font-size="42" font-family="Arial">CL Technology GmbH</text>
  <text x="120" y="420" fill="#ffffff" font-size="64" font-family="Arial">${safeTitle}</text>
  <text x="120" y="520" fill="#d5e4ef" font-size="40" font-family="Arial">${safeCity}</text>
  <text x="120" y="1700" fill="#7ddecf" font-size="36" font-family="Arial">Motiv ${index}</text>
</svg>`;
}
