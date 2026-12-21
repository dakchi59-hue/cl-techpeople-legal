"use client";

import Link from "next/link";
import { useOwnerMode } from "@/components/OwnerMode";

export function OwnerBar() {
  const { owner, editing, setEditing } = useOwnerMode();
  if (!owner) return null;

  async function signOut() {
    await fetch("/api/admin/session", { method: "DELETE" });
    window.location.reload();
  }

  return (
    <div className="owner-bar">
      <p>Administration aktiv.</p>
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
        <button type="button" className="btn btn--ghost btn--small" onClick={signOut}>
          Abmelden
        </button>
      </div>
    </div>
  );
}
