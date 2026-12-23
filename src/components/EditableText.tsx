"use client";

import { useState } from "react";
import { useOwnerMode } from "@/components/OwnerMode";

type EditableTextProps = {
  k: string;
  as?: "p" | "h1" | "h2" | "h3" | "span";
  className?: string;
};

export function EditableText({ k, as = "p", className }: EditableTextProps) {
  const { editing, content, saveText } = useOwnerMode();
  const value = content[k] ?? "";
  const Tag = as;
  const [draft, setDraft] = useState(value);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!editing) {
    return <Tag className={className}>{value}</Tag>;
  }

  return (
    <span className="editable">
      <textarea
        className={className}
        value={draft}
        rows={as === "p" ? 4 : 2}
        onChange={(event) => setDraft(event.target.value)}
      />
      <button
        type="button"
        className="btn btn--small"
        disabled={busy || draft.trim() === value}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            await saveText(k, draft.trim());
          } catch (err) {
            setError(err instanceof Error ? err.message : "Fehler");
          } finally {
            setBusy(false);
          }
        }}
      >
        Speichern
      </button>
      {error ? <span className="editable__error">{error}</span> : null}
    </span>
  );
}
