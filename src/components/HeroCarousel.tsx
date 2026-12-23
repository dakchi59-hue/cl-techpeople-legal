"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EditableText } from "@/components/EditableText";
import { useOwnerMode } from "@/components/OwnerMode";

const INTERVAL_MS = 6500;

const slides = [
  {
    id: "agile",
    href: "/agile-transformation",
    image: "/carousel/agile.jpg",
    titleKey: "home.carousel.agile.title",
    textKey: "home.carousel.agile.text",
  },
  {
    id: "test",
    href: "/software-test",
    image: "/carousel/testing.jpg",
    titleKey: "home.carousel.test.title",
    textKey: "home.carousel.test.text",
  },
  {
    id: "it",
    href: "/it-loesungen",
    image: "/carousel/it.jpg",
    titleKey: "home.carousel.it.title",
    textKey: "home.carousel.it.text",
  },
  {
    id: "schulungen",
    href: "/schulungen",
    image: "/carousel/schulungen.jpg",
    titleKey: "home.carousel.schulungen.title",
    textKey: "home.carousel.schulungen.text",
  },
  {
    id: "produkte",
    href: "/produkte",
    image: "/carousel/produkte.jpg",
    titleKey: "home.carousel.produkte.title",
    textKey: "home.carousel.produkte.text",
  },
] as const;

export function HeroCarousel() {
  const { content, editing } = useOwnerMode();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const active = slides[index];

  useEffect(() => {
    if (paused || editing) return;
    const id = window.setInterval(() => {
      setIndex((current) => (current + 1) % slides.length);
    }, INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [paused, editing]);

  return (
    <section
      className="hero"
      aria-roledescription="Karussell"
      aria-label="Leistungen von CL Technology GmbH"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="hero__media">
        {slides.map((slide, i) => (
          <Link
            key={slide.id}
            href={slide.href}
            className={`hero__slide ${i === index ? "is-active" : ""}`}
            aria-label={`${content[slide.titleKey]} öffnen`}
            tabIndex={i === index ? 0 : -1}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={slide.image} alt="" />
          </Link>
        ))}
      </div>

      <div className="hero__content">
        <p className="hero__kicker">Leistung</p>
        <EditableText k={active.titleKey} as="h2" className="hero__headline" />
        <EditableText k={active.textKey} as="p" className="hero__support" />
        <div className="hero__actions">
          <Link href={active.href} className="btn">
            Zur Leistungsseite
          </Link>
        </div>
        <div className="hero__controls" role="tablist" aria-label="Karussellsteuerung">
          {slides.map((slide, i) => (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={i === index}
              className={`hero__dot ${i === index ? "is-active" : ""}`}
              onClick={() => setIndex(i)}
            >
              {content[slide.titleKey]}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
