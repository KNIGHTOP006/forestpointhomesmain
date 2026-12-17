"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { DOOR, HOUSE } from "./shapes";

// Times are from navigation start (performance.now()). The grow takes 900ms, so it
// starts by 900ms at the latest to keep the whole sequence within 1.8s.
const MIN_START = 600;
const MAX_START = 900;
const GROW_MS = 900;

/**
 * First-visit loader. The inline script in app/page.tsx sets html[data-loader]
 * (once per session, never with reduced motion) before first paint. CSS shows the
 * overlay and pauses the hero entrance while that attribute is present. This
 * component only decides when to grow and when to remove it.
 */
export default function Loader({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [pct, setPct] = useState(0);
  const [growing, setGrowing] = useState(false);

  useEffect(() => {
    const html = document.documentElement;
    if (!html.hasAttribute("data-loader")) return;

    const img = root.current?.querySelector("img");
    let p = 0;
    let loaded = false;
    let grown = false;
    const timers: number[] = [];
    // Honest counter: eases toward 90% while the image loads, 100% only once it has.
    const tick = window.setInterval(() => {
      p = loaded ? 100 : p + (90 - p) * 0.12;
      setPct(Math.round(p));
    }, 50);

    const stop = () => {
      window.clearInterval(tick);
      timers.forEach(clearTimeout);
      removeEventListener("pointerdown", finish);
      removeEventListener("keydown", finish);
      img?.removeEventListener("load", onLoad);
      img?.removeEventListener("error", onLoad);
    };
    const finish = () => {
      stop();
      html.removeAttribute("data-loader"); // hides overlay, starts hero entrance
      document.getElementById("main")?.focus({ preventScroll: true });
    };
    const grow = () => {
      if (grown) return;
      grown = true;
      // If React started late, the grow gets only the time left before 1.8s.
      const ms = Math.max(0, Math.min(GROW_MS, MAX_START + GROW_MS - performance.now()));
      root.current?.style.setProperty("--grow", `${ms}ms`);
      setGrowing(true);
      timers.push(window.setTimeout(finish, ms));
    };
    const onLoad = () => {
      loaded = true;
      timers.push(window.setTimeout(grow, Math.max(0, MIN_START - performance.now())));
    };

    timers.push(window.setTimeout(grow, Math.max(0, MAX_START - performance.now())));
    if (!img || img.complete) onLoad(); // may have loaded before hydration
    else {
      img.addEventListener("load", onLoad, { once: true });
      img.addEventListener("error", onLoad, { once: true });
    }
    addEventListener("pointerdown", finish);
    addEventListener("keydown", finish);
    return stop; // not finish: StrictMode re-runs effects and the loader must survive that
  }, []);

  return (
    <div ref={root}>
      {children}
      <div className={`loader${growing ? " is-growing" : ""}`} aria-hidden="true">
        {/* Deep forest sheet with the mark cut out; scaling it grows the window. */}
        <svg className="loader-sheet" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">
          <defs>
            <mask id="loader-cut" maskUnits="userSpaceOnUse" x="-2000" y="-2000" width="4100" height="4100">
              <rect x="-2000" y="-2000" width="4100" height="4100" fill="white" />
              <path d={HOUSE} transform="translate(37.5 36) scale(25 28)" fill="black" />
            </mask>
          </defs>
          <rect x="-2000" y="-2000" width="4100" height="4100" fill="var(--color-forest-deep)" mask="url(#loader-cut)" />
          <g className="loader-outline" transform="translate(37.5 36) scale(25 28)" fill="none" stroke="var(--color-mud)" strokeWidth="1" vectorEffect="non-scaling-stroke">
            <path d={HOUSE} vectorEffect="non-scaling-stroke" />
            <path d={DOOR} vectorEffect="non-scaling-stroke" />
          </g>
        </svg>
        <div className="loader-count">
          <span>{pct}%</span>
          <span className="loader-bar"><span style={{ transform: `scaleX(${pct / 100})` }} /></span>
        </div>
      </div>
    </div>
  );
}
