"use client";

import Link from "next/link";
import { useOwnerMode } from "@/components/OwnerMode";

export function OwnerBar() {
  const { owner, localFallback, editing, setEditing } = useOwnerMode();
  if (!owner) return null;

  return (
    <div className="owner-bar">
      <p>
        {localFallback
          ? "Lokaler Bearbeitungsmodus (nur unveröffentlichte lokale Umgebung ohne ADMIN_SECRET)."
          : "Inhaberbereich aktiv."}
      </p>
      <div className="owner-bar__actions">
        <button
          type="button"
          className="btn btn--small"
          onClick={() => setEditing(!editing)}
        >
          {editing ? "Bearbeiten beenden" : "Texte bearbeiten"}
        </button>
        <Link href="/verwaltung" className="btn btn--ghost btn--small">
          Verwaltung
        </Link>
      </div>
    </div>
  );
}
