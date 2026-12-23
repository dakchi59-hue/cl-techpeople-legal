export type VisitSource = "website" | "social";

const SOCIAL_HOST = /(^|\.)(facebook\.com|fb\.com|instagram\.com|tiktok\.com|linkedin\.com)$/i;

export function visitSourceCookie(jobId: number): string {
  return `cl_visit_${jobId}`;
}

export function detectVisitSource(search: string, referrer: string): VisitSource {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const quelle = (params.get("quelle") || params.get("src") || params.get("utm_source") || "").toLowerCase();
  if (
    params.has("fbclid") ||
    params.has("ttclid") ||
    quelle === "social" ||
    quelle === "facebook" ||
    quelle === "instagram" ||
    quelle === "tiktok" ||
    quelle === "meta" ||
    quelle === "linkedin"
  ) {
    return "social";
  }
  try {
    if (referrer) {
      const host = new URL(referrer).hostname;
      if (SOCIAL_HOST.test(host)) return "social";
    }
  } catch {
    return "website";
  }
  return "website";
}

export function visitSourceLabel(value: string | null | undefined): string {
  if (value === "social") return "Soziale Medien";
  if (value === "website") return "CL-Website";
  return "Unbekannt";
}
