"use client";

import { useRouter } from "next/navigation";

export function JobListAdminActions({ id }: { id: number }) {
  const router = useRouter();

  return (
    <div className="hero__actions">
      <a className="btn btn--ghost btn--small" href={`/verwaltung/stellenanzeige/${id}`}>
        Bearbeiten
      </a>
      <a className="btn btn--small" href={`/verwaltung/stellenanzeige/${id}/social`}>
        In sozialen Medien veröffentlichen
      </a>
      <button
        className="btn btn--ghost btn--small"
        type="button"
        onClick={async () => {
          const response = await fetch(`/api/jobs/${id}`, { method: "DELETE" });
          if (response.ok) router.refresh();
        }}
      >
        Löschen
      </button>
    </div>
  );
}
