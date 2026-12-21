"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type OwnerModeValue = {
  owner: boolean;
  localFallback: boolean;
  editing: boolean;
  setEditing: (value: boolean) => void;
  content: Record<string, string>;
  saveText: (key: string, value: string) => Promise<void>;
};

const OwnerModeContext = createContext<OwnerModeValue | null>(null);

export function OwnerModeProvider({
  owner,
  localFallback,
  content,
  children,
}: {
  owner: boolean;
  localFallback: boolean;
  content: Record<string, string>;
  children: ReactNode;
}) {
  const [editing, setEditing] = useState(false);
  const [map, setMap] = useState(content);

  const saveText = useCallback(async (key: string, value: string) => {
    const response = await fetch("/api/content", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, value }),
    });
    const data = (await response.json()) as { error?: string; value?: string };
    if (!response.ok) {
      throw new Error(data.error || "Speichern fehlgeschlagen.");
    }
    setMap((current) => ({ ...current, [key]: data.value ?? value }));
  }, []);

  const value = useMemo(
    () => ({
      owner,
      localFallback,
      editing: owner && editing,
      setEditing,
      content: map,
      saveText,
    }),
    [owner, localFallback, editing, map, saveText],
  );

  return (
    <OwnerModeContext.Provider value={value}>{children}</OwnerModeContext.Provider>
  );
}

export function useOwnerMode() {
  const value = useContext(OwnerModeContext);
  if (!value) {
    throw new Error("OwnerModeProvider fehlt.");
  }
  return value;
}

export function useText(key: string, fallback = "") {
  const { content } = useOwnerMode();
  return content[key] ?? fallback;
}
