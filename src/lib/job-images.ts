import sharp from "sharp";
import { redactAiSecrets } from "@/lib/ai-providers";
import type { JobAd } from "@/lib/jobs-db";
import { readConfig, readSecret, resolveAiTextConfig } from "@/lib/platform-settings";

export type LeadImage = {
  filename: string;
  mime: string;
  content: Buffer;
  source: string;
};

type MotifPlan = {
  search: string;
  prompt: string;
  headline: string;
  subline: string;
};

type StockPhoto = {
  id: string;
  url: string;
  license: string;
  creator: string;
  title: string;
  score: number;
  query: string;
  width: number;
  height: number;
  tags: string;
};

const WIDTH = 1080;
const HEIGHT = 1920;
const OPENVERSE = "https://api.openverse.org/v1/images/";
const USER_AGENT = "CLTechnologyAdPreview/1.0 (admin social ads)";

function clean(value: string, max: number): string {
  return value.replace(/\s+/g, " ").replace(/[<>{}]/g, "").trim().slice(0, max);
}

function roleTitle(title: string): string {
  return clean(title.replace(/\s+\d{8,}$/, ""), 70) || "Fachkraft";
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wrapLine(value: string, max: number): string[] {
  const words = value.split(" ").filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > max && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 3);
}

function fallbackPlans(job: JobAd): MotifPlan[] {
  const role = roleTitle(job.title);
  const city = clean(job.city || job.location, 40);
  const contract = clean(job.contract_type, 40);
  const schedule = clean(job.employment_type, 40);
  const place = [city, contract, schedule].filter(Boolean).join(" · ");
  const task = clean(job.mission || job.description || job.summary, 90);
  return [
    {
      search: "office worker computer portrait",
      prompt: `Ultra realistic documentary photograph of one adult ${role} working at a computer in a real workplace${city ? ` in ${city}` : ""}. Waist-up, natural light, real person, no text, no letters, no logo, no watermark.`,
      headline: `${role} (m/w/d)`,
      subline: place || "CL Technology GmbH",
    },
    {
      search: "colleagues office meeting people",
      prompt: `Ultra realistic documentary photograph of two adult colleagues collaborating as ${role} in a real office. Medium workplace shot, natural light, no text, no logo, no watermark.`,
      headline: task || `${role} im Team`,
      subline: city ? `${city} · Zusammenarbeit im Team` : "Zusammenarbeit im Team",
    },
    {
      search: "woman working laptop portrait",
      prompt: `Ultra realistic documentary photograph of an adult ${role} at work with the wider workplace visible${city ? `, urban office atmosphere associated with ${city}` : ""}. Environmental portrait, natural light, no text, no logo, no watermark.`,
      headline: city ? `Jetzt in ${city} bewerben` : "Jetzt bewerben",
      subline: "CL Technology GmbH",
    },
  ];
}

async function planMotifs(job: JobAd): Promise<MotifPlan[]> {
  const fallback = fallbackPlans(job);
  const config = await resolveAiTextConfig();
  if (!config) return fallback;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Math.min(config.timeout, 40) * 1000);
  try {
    const response = await fetch(`${config.baseUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0.4,
        max_tokens: 1200,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "Plane genau drei unterschiedliche vertikale Recruiting-Motive. Antworte als JSON mit motifs: [{search, prompt, headline, subline}]. search ist eine kurze englische Openverse-Suche nach echten Fotos von Menschen bei der Arbeit. prompt ist ein englischer Fotobrief ohne Text, Logo oder Wasserzeichen. headline und subline sind Deutsch. Die headline enthält (m/w/d), wenn sie die Stelle nennt.",
          },
          {
            role: "user",
            content: JSON.stringify({
              title: roleTitle(job.title),
              city: job.city || job.location,
              contract: job.contract_type,
              schedule: job.employment_type,
              description: clean(job.description, 400),
              mission: clean(job.mission, 400),
            }),
          },
        ],
      }),
      signal: controller.signal,
    });
    const raw = await response.text();
    if (!response.ok) return fallback;
    const parsed = JSON.parse(raw) as { choices?: { message?: { content?: string } }[] };
    const content = parsed.choices?.[0]?.message?.content ?? "";
    const body = JSON.parse(content) as { motifs?: Partial<MotifPlan>[] };
    const motifs = Array.isArray(body.motifs) ? body.motifs : [];
    return fallback.map((item, index) => {
      const planned = motifs[index] ?? {};
      return {
        search: clean(String(planned.search || item.search), 120) || item.search,
        prompt: clean(String(planned.prompt || item.prompt), 500) || item.prompt,
        headline: clean(String(planned.headline || item.headline), 80) || item.headline,
        subline: clean(String(planned.subline || item.subline), 90) || item.subline,
      };
    });
  } catch {
    return fallback;
  } finally {
    clearTimeout(timer);
  }
}

function looksLikeNamedPerson(title: string): boolean {
  if (title.includes(",")) return true;
  const words = title.trim().split(/\s+/).filter(Boolean);
  if (words.length < 2 || words.length > 4) return false;
  if (/\b(office|laptop|computer|desk|meeting|work|working|business|team|colleague|portrait)\b/i.test(title)) return false;
  return words.every((word) => /^\p{L}[\p{L}'’-]*$/u.test(word) && word[0] === word[0].toUpperCase());
}

function tagNames(item: { tags?: { name?: string }[] }): string[] {
  return (item.tags ?? []).map((tag) => String(tag.name || "").toLowerCase());
}

function stockScore(item: {
  title?: string;
  tags?: { name?: string }[];
  width?: number;
  height?: number;
  category?: string;
}): number {
  const tags = tagNames(item);
  const rawTitle = String(item.title || "");
  const title = rawTitle.toLowerCase();
  const haystack = `${title} ${tags.join(" ")}`;
  if (item.category && item.category !== "photograph") return -1;
  if (Math.max(item.width || 0, item.height || 0) < 640) return -1;
  if (
    /\b(text|logo|watermark|sign|poster|navy|dental|military|uniform|flag|crypto|cryptocurrency|blockchain|bitcoin|veteran|minister|secretary|nurse|hospital|medical|microscope|tights|breakfast|toast|eating|meal|snack|lunch|stressed|stress|frustrated|frustration|headache|tired|sad|angry|anxiety|anxious|burnout|depressed|crying|upset|overwhelmed|worried)\b/.test(
      haystack,
    )
  ) {
    return -1;
  }
  const person = /\b(person|people|man|men|woman|women|adult|guy|female|male|team|colleague|colleagues|businessman|businesswoman|employee|portrait|face|girl|boy)\b/.test(
    haystack,
  );
  if (!person) return -1;
  if (looksLikeNamedPerson(rawTitle)) return -1;
  if (/\b(close-up|closeup|close up|breakfast|brunch|croissant)\b/.test(haystack)) return -1;
  if (/\bhands\b/.test(haystack) && !/\b(face|portrait|smiling|smile)\b/.test(haystack)) return -1;
  let score = 4;
  for (const word of ["office", "computer", "laptop", "desk", "meeting", "workplace", "working", "colleague"]) {
    if (haystack.includes(word)) score += 2;
  }
  if (!/\b(office|desk|meeting|workplace|colleague|coworking)\b/.test(haystack)) return -1;
  if ((item.height || 0) >= (item.width || 0)) score += 8;
  if (Math.max(item.width || 0, item.height || 0) >= 1600) score += 3;
  if (/\b(portrait|face|adult|smiling|smile)\b/.test(haystack)) score += 4;
  if (/\b(desk|office|workplace|meeting)\b/.test(haystack)) score += 6;
  if (/\b(close-up|closeup|close up|headshot)\b/.test(haystack)) score -= 10;
  if (/\b(apple|macbook)\b/.test(haystack)) score -= 2;
  if (/\b(overhead|aerial|top view|bird)\b/.test(haystack)) score -= 3;
  return score;
}

async function searchOpenverse(query: string, tallOnly = false): Promise<StockPhoto[]> {
  const params = new URLSearchParams({
    q: query.slice(0, 180),
    license: "pdm,cc0,by",
    category: "photograph",
    page_size: "20",
    mature: "false",
  });
  if (tallOnly) params.set("aspect_ratio", "tall");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(`${OPENVERSE}?${params}`, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.ok) return [];
    const data = (await response.json()) as {
      results?: {
        id?: string;
        url?: string;
        license?: string;
        creator?: string;
        title?: string;
        category?: string;
        width?: number;
        height?: number;
        tags?: { name?: string }[];
      }[];
    };
    return (data.results ?? [])
      .map((item) => ({ item, score: stockScore(item) }))
      .filter((row) => row.score >= 0 && row.item.id && row.item.url)
      .sort((a, b) => b.score - a.score)
      .map((row) => ({
        id: String(row.item.id),
        url: String(row.item.url),
        license: String(row.item.license || ""),
        creator: clean(String(row.item.creator || ""), 60),
        title: clean(String(row.item.title || ""), 80),
        score: row.score,
        query,
        width: Number(row.item.width || 0),
        height: Number(row.item.height || 0),
        tags: tagNames(row.item).join(" "),
      }));
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

function sniffImage(bytes: Buffer): boolean {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return true;
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50) return true;
  return bytes.length >= 12 && bytes.subarray(8, 12).toString("ascii") === "WEBP";
}

function largerPhotoUrl(url: string): string {
  return url.replace(/_b(\.[a-z]+)$/i, "_k$1");
}

async function fetchPhotoBytes(url: string): Promise<Buffer | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "image/*" },
      signal: controller.signal,
      redirect: "follow",
      cache: "no-store",
    });
    if (!response.ok) return null;
    const bytes = Buffer.from(await response.arrayBuffer());
    if (!sniffImage(bytes) || bytes.length < 8000) return null;
    return bytes;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function downloadPhoto(url: string): Promise<Buffer | null> {
  const larger = largerPhotoUrl(url);
  const bytes = (larger !== url ? await fetchPhotoBytes(larger) : null) || (await fetchPhotoBytes(url));
  if (!bytes) return null;
  const meta = await sharp(bytes).metadata();
  if ((meta.width || 0) < 480 || (meta.height || 0) < 480) return null;
  return bytes;
}

async function photoSharpness(bytes: Buffer): Promise<number> {
  const { data, info } = await sharp(bytes).greyscale().resize(240, 240, { fit: "inside" }).raw().toBuffer({ resolveWithObject: true });
  const width = info.width;
  const height = info.height;
  let sum = 0;
  let sumSq = 0;
  let count = 0;
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const index = y * width + x;
      const value =
        data[index - width] + data[index - 1] + data[index + 1] + data[index + width] - 4 * data[index];
      sum += value;
      sumSq += value * value;
      count += 1;
    }
  }
  if (!count) return 0;
  const mean = sum / count;
  return sumSq / count - mean * mean;
}

function titleKey(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

async function findStockPhoto(
  plan: MotifPlan,
  plans: MotifPlan[],
  used: Set<string>,
  usedTitles: Set<string>,
  usedCreators: Set<string>,
  pool: StockPhoto[],
): Promise<{ bytes: Buffer; credit: string } | null> {
  if (pool.length === 0) {
    const queries = [
      ...new Set([
        "woman working laptop office",
        "business people workplace",
        "colleagues working office",
        ...plans.map((item) => item.search),
        "office worker computer portrait",
      ]),
    ].slice(0, 5);
    const seen = new Set<string>();
    const addHits = (hits: StockPhoto[]) => {
      for (const hit of hits) {
        if (seen.has(hit.id)) continue;
        seen.add(hit.id);
        pool.push(hit);
      }
    };
    for (const query of queries) {
      addHits(await searchOpenverse(query, true));
      const portraits = pool.filter((item) => item.height >= item.width).length;
      if (portraits >= 6) break;
    }
    if (pool.filter((item) => item.height >= item.width).length < 3) {
      for (const query of queries.slice(0, 3)) {
        addHits(await searchOpenverse(query, false));
      }
    }
  }
  const ranked = [...pool].sort((a, b) => {
    const aMatch = a.query === plan.search ? 1 : 0;
    const bMatch = b.query === plan.search ? 1 : 0;
    const aPortrait = a.height >= a.width ? 1 : 0;
    const bPortrait = b.height >= b.width ? 1 : 0;
    if (aPortrait !== bPortrait) return bPortrait - aPortrait;
    if (aMatch !== bMatch) return bMatch - aMatch;
    return b.score - a.score;
  });
  for (const portraitOnly of [true, false]) {
    for (const distinctCreator of [true, false]) {
      for (const hit of ranked) {
        if (portraitOnly && hit.height < hit.width) continue;
        const key = titleKey(hit.title);
        const creator = hit.creator.toLowerCase();
        if (used.has(hit.id)) continue;
        if (distinctCreator && creator && usedCreators.has(creator)) continue;
        const bytes = await downloadPhoto(hit.url);
        if (!bytes) continue;
        const pixels = await sharp(await sharp(bytes).rotate().toBuffer()).metadata();
        if (portraitOnly && (pixels.height || 0) < (pixels.width || 0)) continue;
        if ((await photoSharpness(bytes)) < 300) continue;
        used.add(hit.id);
        if (key) usedTitles.add(key);
        if (creator) usedCreators.add(creator);
        const credit = hit.license === "by" ? `Foto: ${hit.creator || "Openverse"} · CC BY` : "";
        return { bytes, credit };
      }
    }
  }
  return null;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchImage(
  url: string,
  init: RequestInit,
  timeout: number,
  apiKey: string,
): Promise<{ bytes: Buffer; status: number; retryAfter: number }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout * 1000);
  try {
    const response = await fetch(url, { ...init, signal: controller.signal, redirect: "follow", cache: "no-store" });
    const retry = Number(response.headers.get("retry-after") || "0");
    return {
      bytes: Buffer.from(await response.arrayBuffer()),
      status: response.status,
      retryAfter: Number.isFinite(retry) && retry > 0 ? retry : 45,
    };
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("Die Bilderzeugung hat das Zeitlimit überschritten.");
    }
    const message = error instanceof Error ? error.message : "Die Bilderzeugung ist fehlgeschlagen.";
    throw new Error(apiKey ? redactAiSecrets(message, apiKey) : message);
  } finally {
    clearTimeout(timer);
  }
}

async function generateOpenAi(prompt: string, apiKey: string, baseUrl: string, model: string, timeout: number): Promise<Buffer> {
  const result = await fetchImage(
    `${baseUrl.replace(/\/$/, "")}/images/generations`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: model || "dall-e-3",
        prompt,
        size: "1024x1792",
        quality: (model || "dall-e-3").includes("dall-e-3") ? "hd" : undefined,
        n: 1,
      }),
    },
    timeout,
    apiKey,
  );
  if (result.status === 401 || result.status === 403) {
    throw new Error("OpenAI hat die Bilderzeugung abgelehnt. Prüfen Sie den Bild-API-Schlüssel unter Verwaltung > Plattformen, Bereich Bilder.");
  }
  if (result.status < 200 || result.status >= 300 || !result.bytes.length) {
    throw new Error(`OpenAI hat kein Foto geliefert (${result.status}).`);
  }
  const parsed = JSON.parse(result.bytes.toString("utf8")) as { data?: { b64_json?: string; url?: string }[] };
  const item = parsed.data?.[0];
  if (item?.b64_json) {
    const bytes = Buffer.from(item.b64_json, "base64");
    if (sniffImage(bytes)) return bytes;
  }
  if (item?.url) {
    const downloaded = await downloadPhoto(item.url);
    if (downloaded) return downloaded;
  }
  throw new Error("OpenAI hat kein Foto geliefert.");
}

async function generatePollinations(prompt: string, apiKey: string, timeout: number, seed: number): Promise<Buffer> {
  const params = new URLSearchParams({
    width: "768",
    height: "1365",
    model: "flux",
    nologo: "true",
    seed: String(seed),
  });
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?${params}`;
  const headers: Record<string, string> = { "User-Agent": USER_AGENT, Accept: "image/*" };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const result = await fetchImage(url, { method: "GET", headers }, timeout, apiKey);
    if (result.status === 402 && attempt < 4) {
      await sleep(Math.min(Math.max(result.retryAfter, 1), 60) * 1000);
      continue;
    }
    if (result.status >= 200 && result.status < 300 && sniffImage(result.bytes)) return result.bytes;
    if (result.status === 401 || result.status === 403) {
      throw new Error(
        apiKey
          ? "Pollinations hat die Anfrage abgelehnt. Prüfen Sie den Pollinations-Schlüssel unter Verwaltung > Plattformen, Bereich Bilder."
          : "Pollinations hat die Anfrage ohne Schlüssel abgelehnt.",
      );
    }
    if (result.status === 402) {
      throw new Error(
        apiKey
          ? "Pollinations ist gerade ausgelastet. Bitte erzeugen Sie die Motive gleich noch einmal."
          : "Der öffentliche Pollinations-Zugang ist ausgelastet. Der Pollinations-Schlüssel unter Verwaltung > Plattformen, Bereich Bilder, ist optional und hilft, wenn der öffentliche Zugang kein Foto liefert.",
      );
    }
    throw new Error(`Pollinations hat kein Foto geliefert (${result.status}).`);
  }
  throw new Error(
    apiKey
      ? "Pollinations ist gerade ausgelastet. Bitte erzeugen Sie die Motive gleich noch einmal."
      : "Der öffentliche Pollinations-Zugang ist ausgelastet. Der Pollinations-Schlüssel unter Verwaltung > Plattformen, Bereich Bilder, ist optional und hilft, wenn der öffentliche Zugang kein Foto liefert.",
  );
}

async function generatePhoto(prompt: string, seed: number): Promise<{ bytes: Buffer; source: string }> {
  const config = await readConfig("images");
  const openaiKey = await readSecret("images", "image_api_key");
  const pollinationsKey = await readSecret("images", "image_pollinations_key");
  const timeout = Math.max(40, Number(config.image_timeout) || 40);
  const baseUrl = String(config.image_base_url || "").trim() || "https://api.openai.com/v1";
  const model = String(config.image_model || "").trim() || "dall-e-3";
  const noTextPrompt = `${prompt} The photograph contains no text, no letters, no logo, and no watermark.`;

  if (openaiKey) {
    try {
      return {
        bytes: await generateOpenAi(noTextPrompt, openaiKey, baseUrl, model, timeout),
        source: "openai-dall-e-3",
      };
    } catch (error) {
      if (String(config.image_provider || "auto").toLowerCase() === "openai") throw error;
    }
  }

  try {
    return {
      bytes: await generatePollinations(noTextPrompt, pollinationsKey, Math.max(timeout, 90), seed),
      source: pollinationsKey ? "pollinations-flux" : "pollinations-flux-public",
    };
  } catch (error) {
    if (!openaiKey) throw error;
    return {
      bytes: await generateOpenAi(noTextPrompt, openaiKey, baseUrl, model, timeout),
      source: "openai-dall-e-3",
    };
  }
}

function overlaySvg(headline: string, subline: string, credit: string): Buffer {
  const headlineLines = wrapLine(headline, 22);
  const sublineLines = wrapLine(subline, 32);
  const headlineSvg = headlineLines
    .map((line, index) => `<text x="72" y="${1340 + index * 78}" fill="#ffffff" font-size="64" font-family="DejaVu Sans" font-weight="700">${escapeXml(line)}</text>`)
    .join("");
  const subStart = 1340 + headlineLines.length * 78 + 24;
  const subSvg = sublineLines
    .map((line, index) => `<text x="72" y="${subStart + index * 48}" fill="#d5e4ef" font-size="36" font-family="DejaVu Sans">${escapeXml(line)}</text>`)
    .join("");
  const creditSvg = credit
    ? `<text x="72" y="1848" fill="#d5e4ef" font-size="22" font-family="DejaVu Sans">${escapeXml(credit)}</text>`
    : "";
  return Buffer.from(`<svg width="${WIDTH}" height="${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0.40" stop-color="#0c2340" stop-opacity="0"/>
    <stop offset="0.56" stop-color="#0c2340" stop-opacity="0.62"/>
    <stop offset="0.72" stop-color="#0c2340" stop-opacity="0.90"/>
    <stop offset="1" stop-color="#0c2340" stop-opacity="0.96"/>
      </linearGradient>
    </defs>
    <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#fade)"/>
    <text x="74" y="1248" fill="#04101c" font-size="34" font-family="DejaVu Sans" font-weight="700" opacity="0.7">CL Technology GmbH</text>
    <text x="72" y="1244" fill="#ffffff" font-size="34" font-family="DejaVu Sans" font-weight="700">CL Technology GmbH</text>
    ${headlineSvg}
    ${subSvg}
    ${creditSvg}
  </svg>`);
}

async function composeLeadImage(photo: Buffer, plan: MotifPlan, credit: string): Promise<Buffer> {
  const oriented = await sharp(photo).rotate().toBuffer();
  const meta = await sharp(oriented).metadata();
  const portrait = (meta.height || HEIGHT) >= (meta.width || WIDTH);
  const base = await sharp(oriented)
    .resize(WIDTH, HEIGHT, { fit: "cover", position: portrait ? "attention" : "entropy" })
    .jpeg({ quality: 88 })
    .toBuffer();
  return sharp(base)
    .composite([{ input: overlaySvg(plan.headline, plan.subline, credit), top: 0, left: 0 }])
    .jpeg({ quality: 88 })
    .toBuffer();
}

export async function generateLeadImages(job: JobAd): Promise<LeadImage[]> {
  const plans = await planMotifs(job);
  const used = new Set<string>();
  const usedTitles = new Set<string>();
  const usedCreators = new Set<string>();
  const pool: StockPhoto[] = [];
  const images: LeadImage[] = [];
  for (const index of [1, 2, 3]) {
    const plan = plans[index - 1];
    const stock = await findStockPhoto(plan, plans, used, usedTitles, usedCreators, pool);
    const photo = stock
      ? { bytes: stock.bytes, source: "openverse-real", credit: stock.credit }
      : { ...(await generatePhoto(plan.prompt, job.id * 10 + index)), credit: "" };
    const content = await composeLeadImage(photo.bytes, plan, photo.credit);
    images.push({
      filename: `motiv-${index}.jpg`,
      mime: "image/jpeg",
      content,
      source: photo.source,
    });
  }
  return images;
}

export async function imageGenerationHint(): Promise<string> {
  const openaiKey = await readSecret("images", "image_api_key");
  const pollinationsKey = await readSecret("images", "image_pollinations_key");
  if (openaiKey) {
    return "Zuerst echte Openverse-Fotos. Fehlt ein passendes Foto, erzeugt OpenAI dall-e-3 ein Foto. Danach kommen Überschrift, Unterzeile und CL Technology GmbH auf das Bild.";
  }
  if (pollinationsKey) {
    return "Zuerst echte Openverse-Fotos. Fehlt ein passendes Foto, erzeugt Pollinations mit dem Modell flux ein Foto. Danach kommen Überschrift, Unterzeile und CL Technology GmbH auf das Bild.";
  }
  return "Zuerst echte Openverse-Fotos, ohne Schlüssel. Fehlt ein passendes Foto, erzeugt Pollinations mit dem Modell flux ein Foto. Ein Pollinations-Schlüssel unter Verwaltung > Plattformen, Bereich Bilder, ist optional. Danach kommen Überschrift, Unterzeile und CL Technology GmbH auf das Bild.";
}
