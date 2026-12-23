"use client";

import { useEffect } from "react";
import { detectVisitSource, visitSourceCookie } from "@/lib/visit-source";

export function VisitSourceMarker({ jobId }: { jobId: number }) {
  useEffect(() => {
    const key = visitSourceCookie(jobId);
    const current = document.cookie
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${key}=`))
      ?.slice(key.length + 1);
    const detected = detectVisitSource(window.location.search, document.referrer);
    const next = current === "social" || detected === "social" ? "social" : "website";
    document.cookie = `${key}=${next}; Path=/; SameSite=Lax`;
  }, [jobId]);
  return null;
}

export function readVisitSource(jobId: number): "website" | "social" {
  const key = visitSourceCookie(jobId);
  const current = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${key}=`))
    ?.slice(key.length + 1);
  return current === "social" ? "social" : "website";
}
