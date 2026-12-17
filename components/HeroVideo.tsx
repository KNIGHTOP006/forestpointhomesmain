"use client";

import { useEffect, useState } from "react";

/**
 * Starts the hero video (#hero-video) once React runs, never with reduced motion, and gives it
 * the pause button that moving content longer than 5s needs (WCAG 2.2.2).
 */
export default function HeroVideo() {
  const [playing, setPlaying] = useState(false);
  const video = () => document.getElementById("hero-video") as HTMLVideoElement | null;

  useEffect(() => {
    const v = video();
    if (!v) return;
    const sync = () => setPlaying(!v.paused);
    v.addEventListener("play", sync);
    v.addEventListener("pause", sync);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) v.play().catch(() => {}); // blocked (data saver): poster stays
    return () => {
      v.removeEventListener("play", sync);
      v.removeEventListener("pause", sync);
    };
  }, []);

  return (
    <button
      onClick={() => (playing ? video()?.pause() : video()?.play())}
      aria-label={playing ? "Pause video" : "Play video"}
      className="absolute right-5 bottom-5 grid size-11 place-items-center rounded-full bg-forest-deep/50 text-mud backdrop-blur-sm hover:bg-forest-deep/70 md:right-14 md:bottom-[72px]"
    >
      <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
        {playing ? <path d="M2 1h3.5v12H2zM8.5 1H12v12H8.5z" /> : <path d="M3 1l10 6-10 6z" />}
      </svg>
    </button>
  );
}
