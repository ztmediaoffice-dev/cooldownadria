"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Petlja u heroju: 3D kadrovi bez natpisa i bez zvuka, kreće sama.
 * Gumb za pauzu je tu zbog pristupačnosti (WCAG 2.2.2). Uz smanjeno
 * kretanje petlja ne kreće sama.
 */
const POSTER = "/video/cooldown-adria-petlja-poster-1280.jpg";

export function HeroVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      v.play().catch(() => setPlaying(false));
    }
  }, []);

  function togglePlay() {
    const v = ref.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  }

  return (
    <div className="hero__video">
      {/* 21.11.2026. (Lighthouse): lakše verzije petlje, 854 px za mobitel (0,44 MB) i 1280 px
          za ostalo (0,87 MB), umjesto 1920 px (3,4 MB). preload="auto" ostaje: Lighthouse kao LCP
          računa prvi kadar videa, pa video mora krenuti odmah s HTML-om (s „none” LCP je bio 4,5 s). */}
      <video
        ref={ref}
        poster={POSTER}
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
        tabIndex={-1}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      >
        <source src="/video/cooldown-adria-petlja-854.mp4" type="video/mp4" media="(max-width: 700px)" />
        <source src="/video/cooldown-adria-petlja-1280.mp4" type="video/mp4" />
      </video>
      <div className="hero__video-controls">
        <button type="button" className="hero__video-btn" onClick={togglePlay}>
          {playing ? (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="6" y="5" width="4" height="14" rx="1" />
              <rect x="14" y="5" width="4" height="14" rx="1" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
            </svg>
          )}
          <span className="sr-only">{playing ? "Zaustavi animaciju" : "Pokreni animaciju"}</span>
        </button>
      </div>
    </div>
  );
}
