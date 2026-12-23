const STOP = new Set([
  "und",
  "oder",
  "der",
  "die",
  "das",
  "ein",
  "eine",
  "mit",
  "für",
  "von",
  "den",
  "dem",
  "des",
  "im",
  "in",
  "am",
  "zu",
  "auf",
  "ist",
  "sind",
  "sie",
  "wir",
  "ihr",
  "ihre",
  "als",
  "auch",
  "bei",
  "nach",
  "über",
  "the",
  "and",
  "for",
]);

function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .split(/\s+/)
    .map((item) => item.trim())
    .filter((item) => item.length >= 4 && !STOP.has(item));
}

export function matchingPercent(jobText: string, candidateText: string): number | null {
  const required = [...new Set(tokens(jobText))];
  const candidate = new Set(tokens(candidateText));
  if (required.length < 3 || candidate.size < 3) return null;
  const hits = required.filter((term) => candidate.has(term)).length;
  return Math.round((hits / required.length) * 100);
}
