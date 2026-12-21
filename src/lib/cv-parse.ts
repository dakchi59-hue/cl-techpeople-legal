import { inflateSync } from "node:zlib";
import type {
  EducationRow,
  ExperienceRow,
  LanguageRow,
  SkillRow,
  TrainingRow,
} from "@/lib/profile";

export type ParsedCv = {
  profession: string;
  experience: ExperienceRow[];
  education: EducationRow[];
  training: TrainingRow[];
  languages: LanguageRow[];
  skills: SkillRow[];
};

const LANGUAGE_NAMES = [
  "Deutsch",
  "Englisch",
  "Französisch",
  "Spanisch",
  "Italienisch",
  "Arabisch",
  "Türkisch",
  "Russisch",
  "Polnisch",
  "Niederländisch",
];

const LEVELS = [
  "Muttersprachlich",
  "Muttersprache",
  "Verhandlungssicher",
  "Grundkenntnisse",
  "Fließend",
  "C2",
  "C1",
  "B2",
  "B1",
  "A2",
  "A1",
  "Gut",
];

export function aiConfigured(): boolean {
  return Boolean(process.env.OPENAI_API_KEY?.trim());
}

export async function extractCvText(
  filename: string,
  bytes: Buffer,
): Promise<string> {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".txt")) return bytes.toString("utf8");
  if (lower.endsWith(".docx")) return extractDocx(bytes);
  if (lower.endsWith(".pdf")) return extractPdf(bytes);
  return "";
}

function extractDocx(bytes: Buffer): string {
  const xml = readZipEntry(bytes, "word/document.xml");
  if (!xml) return "";
  return xml
    .replace(/<w:tab\/>/g, "\t")
    .replace(/<\/w:p>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

function readZipEntry(bytes: Buffer, wanted: string): string | null {
  let offset = 0;
  while (offset + 30 < bytes.length) {
    if (bytes.readUInt32LE(offset) !== 0x04034b50) break;
    const method = bytes.readUInt16LE(offset + 8);
    const compressed = bytes.readUInt32LE(offset + 18);
    const nameLen = bytes.readUInt16LE(offset + 26);
    const extraLen = bytes.readUInt16LE(offset + 28);
    const name = bytes.subarray(offset + 30, offset + 30 + nameLen).toString("utf8");
    const start = offset + 30 + nameLen + extraLen;
    const data = bytes.subarray(start, start + compressed);
    if (name === wanted) {
      if (method === 0) return data.toString("utf8");
      if (method === 8) return inflateSync(data).toString("utf8");
      return null;
    }
    offset = start + compressed;
  }
  return null;
}

function extractPdf(bytes: Buffer): string {
  const raw = bytes.toString("latin1");
  const chunks: string[] = [];
  const streamRe = /stream\r?\n([\s\S]*?)endstream/g;
  let match: RegExpExecArray | null;
  while ((match = streamRe.exec(raw))) {
    let payload = Buffer.from(match[1], "latin1");
    try {
      payload = inflateSync(payload);
    } catch {
      // uncompressed stream
    }
    const text = payload.toString("latin1");
    const parts = text.match(/\((?:\\.|[^\\)])*\)/g) ?? [];
    for (const part of parts) {
      chunks.push(
        part
          .slice(1, -1)
          .replace(/\\n/g, "\n")
          .replace(/\\([()\\])/g, "$1"),
      );
    }
  }
  return chunks.join(" ").replace(/[ \t]+\n/g, "\n").trim();
}

function section(text: string, names: string[]): string {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((line) =>
    names.some((name) => line.trim().toLowerCase() === name.toLowerCase()),
  );
  if (start < 0) return "";
  const collected: string[] = [];
  for (const line of lines.slice(start + 1)) {
    const trimmed = line.trim();
    if (
      /^(berufserfahrung|experience|studium|ausbildung|education|weiterbildung|sprachen|languages|qualifikationen|kenntnisse|skills)\b/i.test(
        trimmed,
      )
    ) {
      break;
    }
    collected.push(line);
  }
  return collected.join("\n").trim();
}

function heuristicParse(text: string): ParsedCv {
  const professionMatch = text.match(/^\s*Beruf\s*:\s*(.+)$/im);
  const experienceText = section(text, ["Berufserfahrung", "Experience"]);
  const educationText = section(text, ["Studium", "Studium / Diplome", "Ausbildung", "Education"]);
  const trainingText = section(text, ["Weiterbildung", "Weiterbildung / Zertifikate"]);
  const languageText = section(text, ["Sprachen", "Languages"]);
  const skillText = section(text, ["Qualifikationen", "Kenntnisse", "Skills"]);

  const experience: ExperienceRow[] = [];
  const expBlocks = experienceText.split(/\n\s*\n/).map((block) => block.trim()).filter(Boolean);
  for (const block of expBlocks.length ? expBlocks : experienceText ? [experienceText] : []) {
    const lines = block.split(/\n/).map((line) => line.trim()).filter(Boolean);
    const dateLine = lines.find((line) => /\d{4}/.test(line) && /[-–]|bis/i.test(line));
    const dates = dateLine?.match(/(\d{1,2}\/\d{4}|\d{4})\s*[-–bis]+\s*(\d{1,2}\/\d{4}|\d{4}|heute)/i);
    const rest = lines.filter((line) => line !== dateLine);
    if (!rest.length && !dates) continue;
    experience.push({
      dateFrom: dates?.[1] ?? "",
      dateTo: dates?.[2] ?? "",
      employer: rest[0] ?? "",
      position: rest[1] ?? "",
      description: rest.slice(2).join(" "),
    });
  }

  const education: EducationRow[] = [];
  const eduLines = educationText.split(/\n/).map((line) => line.trim()).filter(Boolean);
  if (eduLines.length) {
    const dates = eduLines[0]?.match(/(\d{4})\s*[-–]\s*(\d{4}|heute)/);
    education.push({
      dateFrom: dates?.[1] ?? "",
      dateTo: dates?.[2] ?? "",
      institution: dates ? eduLines[1] ?? "" : eduLines[0] ?? "",
      diploma: dates ? eduLines[2] ?? "" : eduLines[1] ?? "",
      description: eduLines.slice(dates ? 3 : 2).join(" "),
    });
  }

  const training: TrainingRow[] = [];
  for (const line of trainingText.split(/\n/).map((item) => item.trim()).filter(Boolean)) {
    const year = line.match(/\b(19|20)\d{2}\b/)?.[0] ?? "";
    const withoutYear = line.replace(year, "").replace(/^[\s,:-]+/, "");
    const [title, provider] = withoutYear.split(",").map((part) => part.trim());
    if (!title) continue;
    training.push({
      trainedOn: year,
      title,
      provider: provider ?? "",
      description: "",
    });
  }

  const languages: LanguageRow[] = [];
  const languageSource = languageText || text;
  for (const name of LANGUAGE_NAMES) {
    const re = new RegExp(`${name}\\s*[:\\-]?\\s*([^\\n,]*)`, "i");
    const found = languageSource.match(re);
    if (!found) continue;
    const level = LEVELS.find((item) => found[1]?.toLowerCase().includes(item.toLowerCase())) ?? "";
    languages.push({
      language: name,
      level: level === "Muttersprache" ? "Muttersprachlich" : level,
    });
  }

  const skills: SkillRow[] = [];
  if (skillText) {
    for (const name of skillText.split(/[,;\n]/).map((item) => item.trim()).filter(Boolean)) {
      skills.push({ name, kind: "skill", years: "" });
    }
  }

  return {
    profession: professionMatch?.[1]?.trim() ?? "",
    experience: experience.filter((row) => row.employer || row.position || row.description),
    education: education.filter((row) => row.institution || row.diploma),
    training,
    languages,
    skills,
  };
}

async function aiParse(text: string): Promise<ParsedCv | null> {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) return null;
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "Extrahiere nur Fakten aus dem Lebenslauf. Erfinde nichts. Antworte als JSON mit profession, experience[{dateFrom,dateTo,employer,position,description}], education[{dateFrom,dateTo,institution,diploma,description}], training[{trainedOn,title,provider,description}], languages[{language,level}], skills[{name,kind,years}].",
        },
        { role: "user", content: text.slice(0, 9000) },
      ],
    }),
  });
  if (!response.ok) return null;
  const data = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) return null;
  const parsed = JSON.parse(content) as ParsedCv;
  return {
    profession: parsed.profession ?? "",
    experience: parsed.experience ?? [],
    education: parsed.education ?? [],
    training: parsed.training ?? [],
    languages: parsed.languages ?? [],
    skills: parsed.skills ?? [],
  };
}

export async function parseCvText(text: string): Promise<{
  parsed: ParsedCv;
  usedAi: boolean;
  note: string;
}> {
  if (text.trim().length < 40) {
    return {
      parsed: {
        profession: "",
        experience: [],
        education: [],
        training: [],
        languages: [],
        skills: [],
      },
      usedAi: false,
      note: "Aus dem Lebenslauf konnte nicht genug Text gelesen werden. Die Rubriken wurden nicht ergänzt.",
    };
  }

  if (aiConfigured()) {
    try {
      const parsed = await aiParse(text);
      if (parsed) {
        return {
          parsed,
          usedAi: true,
          note: "Lebenslauf ausgewertet: Erfahrung, Studium, Weiterbildung, Sprachen und Qualifikationen wurden übernommen. Bitte prüfen Sie die Angaben.",
        };
      }
    } catch {
      // fall through to heuristic
    }
  }

  return {
    parsed: heuristicParse(text),
    usedAi: false,
    note: "Kein KI-Schlüssel konfiguriert. Der Text wurde ausgelesen. Übernommen wurde nur, was im Lebenslauf eindeutig erkennbar war. Es wurden keine Angaben erfunden.",
  };
}
