"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { AI_PROVIDERS, aiProviderPreset } from "@/lib/ai-providers";
import { IMAGE_PROVIDERS, imageProviderPreset } from "@/lib/image-providers";

type PublicPlatform = {
  service: string;
  label: string;
  config: Record<string, string | number | boolean>;
  secretSet: Record<string, boolean>;
  secretUnreadable?: Record<string, boolean>;
  saved: boolean;
};

type CustomPlatform = {
  id: string;
  label: string;
  baseUrl: string;
  notes: string;
  apiKeySet: boolean;
  apiKeyUnreadable?: boolean;
};

const FIELDS: Record<string, { key: string; label: string; secret?: boolean; type?: string }[]> = {
  meta: [
    { key: "enabled", label: "Aktiv", type: "checkbox" },
    { key: "api_version", label: "API-Version" },
    { key: "app_id", label: "App-ID" },
    { key: "app_secret", label: "App-Geheimnis", secret: true },
    { key: "access_token", label: "Zugriffstoken", secret: true },
    { key: "ad_account_id", label: "Werbekonto" },
    { key: "page_id", label: "Seiten-ID" },
    { key: "privacy_policy_url", label: "Datenschutz-URL" },
    { key: "instagram_actor_id", label: "Instagram-Konto" },
    { key: "daily_budget_eur", label: "Tagesbudget in Euro", type: "number" },
    { key: "bid_amount_eur", label: "Gebot in Euro", type: "number" },
    { key: "countries", label: "Länder" },
    { key: "publish_status", label: "Standardstatus" },
    { key: "facebook_positions", label: "Facebook-Platzierungen" },
    { key: "instagram_positions", label: "Instagram-Platzierungen" },
    { key: "use_auto_bid", label: "Automatisches Gebot", type: "checkbox" },
    { key: "campaign_days", label: "Laufzeit in Tagen", type: "number" },
    { key: "schedule_start", label: "Start" },
  ],
  apollo: [
    { key: "api_key", label: "API-Schlüssel", secret: true },
    { key: "base_url", label: "Basis-URL" },
    { key: "timeout", label: "Timeout", type: "number" },
    { key: "reveal_phone", label: "Telefonnummer abrufen", type: "checkbox" },
  ],
  ai_text: [
    { key: "provider", label: "Anbieter" },
    { key: "api_key", label: "API-Schlüssel", secret: true },
    { key: "base_url", label: "Basis-URL" },
    { key: "model", label: "Modell" },
    { key: "timeout", label: "Timeout", type: "number" },
    { key: "max_tokens", label: "Maximale Tokens", type: "number" },
    { key: "temperature", label: "Temperatur", type: "number" },
  ],
  images: [
    { key: "image_provider", label: "Bildanbieter" },
    { key: "image_api_key", label: "Bild-API-Schlüssel", secret: true },
    { key: "image_pollinations_key", label: "Pollinations-Schlüssel", secret: true },
    { key: "image_base_url", label: "Basis-URL" },
    { key: "image_model", label: "Modell" },
    { key: "image_size", label: "Größe" },
    { key: "image_timeout", label: "Timeout", type: "number" },
  ],
  videos: [
    { key: "provider", label: "Anbieter" },
    { key: "api_key", label: "API-Schlüssel", secret: true },
    { key: "base_url", label: "Basis-URL" },
    { key: "timeout", label: "Timeout", type: "number" },
    { key: "notes", label: "Hinweise" },
  ],
};

export function PlatformSetup() {
  const [builtin, setBuiltin] = useState<PublicPlatform[]>([]);
  const [custom, setCustom] = useState<CustomPlatform[]>([]);
  const [tab, setTab] = useState("meta");
  const [secrets, setSecrets] = useState<Record<string, string>>({});
  const [customForm, setCustomForm] = useState({ label: "", baseUrl: "", notes: "", apiKey: "" });
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [lookupNote, setLookupNote] = useState<string | null>(null);
  const lookupSeq = useRef(0);

  async function reload() {
    const response = await fetch("/api/admin/platforms");
    const data = (await response.json()) as { builtin?: PublicPlatform[]; custom?: CustomPlatform[]; error?: string };
    if (!response.ok) {
      setError(data.error || "Setup konnte nicht geladen werden.");
      return;
    }
    setBuiltin(data.builtin ?? []);
    setCustom(data.custom ?? []);
  }

  useEffect(() => {
    void reload();
  }, []);

  const current = builtin.find((item) => item.service === tab);

  async function lookupProvider(service: "ai_text" | "images", provider: string, typedKey: string) {
    const seq = ++lookupSeq.current;
    setLookupNote("Anbieterdaten werden geladen.");
    try {
      const response = await fetch("/api/admin/platforms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ service, provider, apiKey: typedKey }),
      });
      const data = (await response.json()) as { baseUrl?: string; model?: string; message?: string; error?: string };
      if (seq !== lookupSeq.current) return;
      if (!response.ok) {
        setLookupNote(data.error || "Die aktuellen Anbieterdaten konnten nicht geladen werden. Basis-URL und Modell bleiben auf den Standardwerten.");
        return;
      }
      setBuiltin((items) =>
        items.map((item) => {
          if (item.service !== service) return item;
          if (service === "images") {
            return {
              ...item,
              config: {
                ...item.config,
                image_base_url: data.baseUrl || String(item.config.image_base_url || ""),
                image_model: data.model || String(item.config.image_model || ""),
              },
            };
          }
          return {
            ...item,
            config: {
              ...item.config,
              base_url: data.baseUrl || String(item.config.base_url || ""),
              model: data.model || String(item.config.model || ""),
            },
          };
        }),
      );
      setLookupNote(data.message || null);
    } catch {
      if (seq !== lookupSeq.current) return;
      setLookupNote("Die aktuellen Anbieterdaten konnten nicht geladen werden. Basis-URL und Modell bleiben auf den Standardwerten.");
    }
  }

  async function saveBuiltin(event: FormEvent) {
    event.preventDefault();
    if (!current) return;
    setError(null);
    const response = await fetch("/api/admin/platforms", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "save", service: current.service, ...current.config, ...secrets }),
    });
    const data = (await response.json()) as { error?: string; builtin?: PublicPlatform[]; custom?: CustomPlatform[] };
    if (!response.ok) {
      setError(data.error || "Speichern fehlgeschlagen.");
      return;
    }
    setBuiltin(data.builtin ?? []);
    setCustom(data.custom ?? []);
    setSecrets({});
    setNotice("Plattform-Setup gespeichert.");
  }

  async function saveCustom(event: FormEvent) {
    event.preventDefault();
    const response = await fetch("/api/admin/platforms", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "save_custom", ...customForm }),
    });
    const data = (await response.json()) as { error?: string; builtin?: PublicPlatform[]; custom?: CustomPlatform[] };
    if (!response.ok) {
      setError(data.error || "Speichern fehlgeschlagen.");
      return;
    }
    setBuiltin(data.builtin ?? []);
    setCustom(data.custom ?? []);
    setCustomForm({ label: "", baseUrl: "", notes: "", apiKey: "" });
    setNotice("Zusätzliche Plattform gespeichert.");
  }

  return (
    <div>
      <div className="hero__actions">
        {builtin.map((item) => (
          <button key={item.service} className={tab === item.service ? "btn" : "btn btn--ghost"} type="button" onClick={() => { setTab(item.service); setLookupNote(null); }}>
            {item.label}
          </button>
        ))}
        <button className={tab === "custom" ? "btn" : "btn btn--ghost"} type="button" onClick={() => setTab("custom")}>
          Weitere Plattform
        </button>
      </div>
      {current && tab !== "custom" ? (
        <form className="apply-form" onSubmit={saveBuiltin}>
          <p className="apply-form__hint">Geheimnisse werden gespeichert, aber nicht wieder vollständig angezeigt. Ein leeres Feld behält den aktuellen Wert.</p>
          {Object.values(current.secretUnreadable ?? {}).some(Boolean) ? (
            <p className="apply-form__error">
              Ein gespeicherter Schlüssel kann nicht gelesen werden. Bitte geben Sie den Schlüssel erneut ein.
            </p>
          ) : null}
          {current.service === "images" ? (
            <p className="apply-form__hint">
              Ohne Bild-API-Schlüssel sucht die Seite echte Fotos. Mit Schlüssel verwendet die Bilderzeugung Bildanbieter, Basis-URL, Modell und Bild-API-Schlüssel. Für OpenAI oder Gemini / Nano Banana wählen Sie den Anbieter und speichern den Schlüssel. Für einen anderen Bilddienst tragen Sie zusätzlich Basis-URL und Modell ein. Der Schlüssel wird nur hier gespeichert.
            </p>
          ) : null}
          {(FIELDS[current.service] ?? []).map((field) => (
            <label key={field.key}>
              {field.label}
              {field.type === "checkbox" ? (
                <input
                  type="checkbox"
                  checked={Boolean(current.config[field.key])}
                  onChange={(e) =>
                    setBuiltin((items) =>
                      items.map((item) =>
                        item.service === current.service
                          ? { ...item, config: { ...item.config, [field.key]: e.target.checked } }
                          : item,
                      ),
                    )
                  }
                />
              ) : field.secret ? (
                <input
                  type="password"
                  value={secrets[field.key] ?? ""}
                  placeholder={
                    current.secretUnreadable?.[field.key]
                      ? "Erneut eingeben"
                      : current.secretSet[field.key]
                        ? "Gespeichert"
                        : ""
                  }
                  autoComplete="new-password"
                  onChange={(e) => setSecrets({ ...secrets, [field.key]: e.target.value })}
                />
              ) : current.service === "images" && field.key === "image_provider" ? (
                <select
                  value={String(current.config[field.key] ?? "auto")}
                  onChange={(e) => {
                    const provider = e.target.value;
                    const preset = imageProviderPreset(provider);
                    setLookupNote(null);
                    setBuiltin((items) =>
                      items.map((item) =>
                        item.service === current.service
                          ? {
                              ...item,
                              config: {
                                ...item.config,
                                image_provider: provider,
                                ...(preset && provider !== "auto" && provider !== "generic"
                                  ? { image_base_url: preset.baseUrl, image_model: preset.model }
                                  : {}),
                              },
                            }
                          : item,
                      ),
                    );
                    if (provider === "openai" || provider === "gemini") {
                      void lookupProvider("images", provider, secrets.image_api_key ?? "");
                    }
                  }}
                >
                  {Object.values(IMAGE_PROVIDERS).map((provider) => (
                    <option key={provider.id} value={provider.id}>
                      {provider.label}
                    </option>
                  ))}
                  {!imageProviderPreset(String(current.config.image_provider ?? "")) ? (
                    <option value={String(current.config.image_provider ?? "")}>
                      {String(current.config.image_provider ?? "")}
                    </option>
                  ) : null}
                </select>
              ) : current.service === "ai_text" && field.key === "provider" ? (
                <select
                  value={String(current.config[field.key] ?? "openai")}
                  onChange={(e) => {
                    const provider = e.target.value;
                    const preset = aiProviderPreset(provider);
                    setLookupNote(null);
                    setBuiltin((items) =>
                      items.map((item) =>
                        item.service === current.service
                          ? {
                              ...item,
                              config: {
                                ...item.config,
                                provider,
                                ...(preset
                                  ? { base_url: preset.baseUrl, model: preset.model }
                                  : {}),
                              },
                            }
                          : item,
                      ),
                    );
                    if (provider === "openai" || provider === "groq") {
                      void lookupProvider("ai_text", provider, secrets.api_key ?? "");
                    }
                  }}
                >
                  {Object.values(AI_PROVIDERS).map((provider) => (
                    <option key={provider.id} value={provider.id}>
                      {provider.label}
                    </option>
                  ))}
                  {!aiProviderPreset(String(current.config.provider ?? "")) ? (
                    <option value={String(current.config.provider ?? "")}>
                      {String(current.config.provider ?? "")}
                    </option>
                  ) : null}
                </select>
              ) : field.key === "publish_status" ? (
                <select
                  value={String(current.config[field.key] ?? "PAUSED")}
                  onChange={(e) =>
                    setBuiltin((items) =>
                      items.map((item) =>
                        item.service === current.service
                          ? { ...item, config: { ...item.config, [field.key]: e.target.value } }
                          : item,
                      ),
                    )
                  }
                >
                  <option value="PAUSED">PAUSED</option>
                  <option value="ACTIVE">ACTIVE</option>
                </select>
              ) : (
                <input
                  type={field.type ?? "text"}
                  value={String(current.config[field.key] ?? "")}
                  onChange={(e) =>
                    setBuiltin((items) =>
                      items.map((item) =>
                        item.service === current.service
                          ? {
                              ...item,
                              config: {
                                ...item.config,
                                [field.key]: field.type === "number" ? Number(e.target.value) : e.target.value,
                              },
                            }
                          : item,
                      ),
                    )
                  }
                />
              )}
            </label>
          ))}
          {lookupNote ? <p className="apply-form__hint">{lookupNote}</p> : null}
          {error ? <p className="apply-form__error">{error}</p> : null}
          {notice ? <p className="apply-form__success">{notice}</p> : null}
          <button className="btn" type="submit">Speichern</button>
        </form>
      ) : null}
      {tab === "custom" ? (
        <div>
          <form className="apply-form" onSubmit={saveCustom}>
            <label>Name<input value={customForm.label} onChange={(e) => setCustomForm({ ...customForm, label: e.target.value })} required /></label>
            <label>Basis-URL<input value={customForm.baseUrl} onChange={(e) => setCustomForm({ ...customForm, baseUrl: e.target.value })} /></label>
            <label>Hinweise<textarea value={customForm.notes} onChange={(e) => setCustomForm({ ...customForm, notes: e.target.value })} /></label>
            <label>API-Schlüssel<input type="password" value={customForm.apiKey} onChange={(e) => setCustomForm({ ...customForm, apiKey: e.target.value })} autoComplete="new-password" /></label>
            <button className="btn" type="submit">Plattform speichern</button>
          </form>
          <ul>
            {custom.map((item) => (
              <li key={item.id}>
                {item.label}{" "}
                {item.apiKeyUnreadable
                  ? "(Schlüssel erneut eingeben)"
                  : item.apiKeySet
                    ? "(Schlüssel gespeichert)"
                    : ""}
                <button
                  className="btn btn--ghost btn--small"
                  type="button"
                  onClick={() => {
                    void fetch("/api/admin/platforms", {
                      method: "PUT",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ action: "delete_custom", id: item.id }),
                    }).then(() => reload());
                  }}
                >
                  Löschen
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
