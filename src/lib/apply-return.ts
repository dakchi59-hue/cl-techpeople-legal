export function applicationPath(jobId: number): string {
  return `/karriere/${jobId}/bewerben`;
}

export function safeApplicationReturn(value: string | null | undefined): string | null {
  if (!value) return null;
  return /^\/karriere\/\d+\/bewerben$/.test(value) ? value : null;
}

export function withReturn(path: string, weiter: string | null | undefined): string {
  const safe = safeApplicationReturn(weiter);
  if (!safe) return path;
  return `${path}?weiter=${encodeURIComponent(safe)}`;
}
