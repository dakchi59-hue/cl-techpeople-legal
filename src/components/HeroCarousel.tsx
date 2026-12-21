"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { focusAreas } from "@/lib/focus-areas";
import { FocusVisual } from "@/components/FocusVisual";

const INTERVAL_MS = 6500;

export function HeroCarousel() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const active = focusAreas[index];

  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => {
      setIndex((current) => (current + 1) % focusAreas.length);
    }, INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [paused]);

  return (
    <section
      className="hero"
      aria-roledescription="Karussell"
      aria-label="Schwerpunkte von CL Technology GmbH"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setPaused(false);
        }
      }}
    >
      <div className="hero__media" aria-hidden="true">
        {focusAreas.map((area, i) => (
          <div
            key={area.id}
            className={`hero__slide ${i === index ? "is-active" : ""}`}
          >
            <FocusVisual kind={area.visual} />
          </div>
        ))}
      </div>

      <div className="hero__content">
        <p className="hero__brand">CL Technology GmbH</p>
        <h1 className="hero__headline">{active.headline}</h1>
        <p className="hero__support">{active.support}</p>
        <div className="hero__actions">
          <Link href="/karriere#bewerben" className="btn">
            Karriere entdecken
          </Link>
          <Link href="/#leistungen" className="btn btn--ghost">
            Leistungen ansehen
          </Link>
        </div>

        <div className="hero__controls" role="tablist" aria-label="Schwerpunkte">
          {focusAreas.map((area, i) => (
            <button
              key={area.id}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={area.title}
              className={`hero__dot ${i === index ? "is-active" : ""}`}
              onClick={() => setIndex(i)}
            >
              <span className="hero__dot-label">{area.title}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
