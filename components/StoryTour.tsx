"use client";

import { useEffect, useRef, useState } from "react";
import type { House } from "@/content/site";
import type { Video } from "@/lib/media";
import EnquireButton from "./EnquireButton";

const HOLD_MS = 200; // a press longer than this pauses (Instagram-style) instead of counting as a tap

/**
 * Full-screen, story-style video tour on the native <dialog> (focus trap, Escape to close).
 * One progress bar per room from house.tour; tap right = next room, tap left = previous,
 * press and hold = pause. Stops at tour.end, before the video's own end card.
 * `start`: the second to open at (a room's start), or null when closed.
 * `wide`: a landscape video (the property tour): fills the screen width and is letterboxed, not cropped.
 */
export default function StoryTour({ house, video, start, onClose, wide }: { house: Pick<House, "name" | "message" | "tour">; video: Video; start: number | null; onClose: () => void; wide?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const hold = useRef<{ timer: number; held: boolean } | null>(null);
  const [t, setT] = useState(0);
  const [end, setEnd] = useState(house.tour?.end ?? 0);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const parts = house.tour?.parts ?? [{ at: 0, label: "Video tour" }];
  const i = Math.max(0, parts.findLastIndex((p) => p.at <= t));
  const finished = end > 0 && t >= end;
  const open = start !== null;

  useEffect(() => {
    const d = dialog.current!;
    const v = player.current!;
    if (open && !d.open) {
      d.showModal();
      v.currentTime = start;
      setT(start);
      v.play().catch((e: DOMException) => {
        if (e.name !== "NotAllowedError") return; // e.g. AbortError: a hold paused it while loading; stay paused
        v.muted = true; // sound blocked by the browser: play muted
        setMuted(true);
        v.play().catch(() => {});
      });
    }
    if (!open && d.open) d.close();
    if (!open) v.pause();
  }, [open, start]);

  // Smooth bars: read the clock every frame while playing.
  useEffect(() => {
    if (!open || paused) return;
    let frame = 0;
    const tick = () => {
      const v = player.current!;
      setT(v.currentTime);
      if (end && v.currentTime >= end) v.pause();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [open, paused, end]);

  const seek = (s: number) => {
    const v = player.current!;
    v.currentTime = s;
    setT(s);
    v.play().catch(() => {});
  };
  const next = () => (i + 1 < parts.length ? seek(parts[i + 1].at) : onClose());
  const prev = () => seek(t - parts[i].at > 1.5 || i === 0 ? parts[i].at : parts[i - 1].at);
  const toggle = () => (player.current!.paused && !finished ? player.current!.play() : player.current!.pause());

  const press = () => {
    hold.current = { held: false, timer: window.setTimeout(() => { hold.current!.held = true; player.current!.pause(); }, HOLD_MS) };
  };
  const release = (tap: () => void) => {
    const h = hold.current;
    hold.current = null;
    if (!h) return;
    clearTimeout(h.timer);
    if (h.held) player.current!.play().catch(() => {});
    else tap();
  };
  const zone = (label: string, tap: () => void, className: string) => (
    <button
      aria-label={label}
      onPointerDown={press}
      onPointerUp={() => release(tap)}
      onPointerLeave={() => hold.current && release(() => {})}
      onClick={(e) => e.detail === 0 && tap()} // keyboard Enter/Space (pointer taps are handled above)
      onContextMenu={(e) => e.preventDefault()} // long press on phones must not open a menu
      className={`absolute inset-y-0 z-10 select-none outline-offset-[-4px] ${className}`}
    />
  );
  const bar = (j: number) => {
    const stop = parts[j + 1]?.at ?? end;
    return j < i || finished ? 1 : j > i ? 0 : Math.min(1, (t - parts[j].at) / Math.max(1, stop - parts[j].at));
  };

  return (
    <dialog
      ref={dialog}
      aria-label={`${house.name} video tour`}
      onClose={onClose}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") next();
        if (e.key === "ArrowLeft") prev();
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-black p-0 text-mud backdrop:bg-transparent"
    >
      <div className={`relative mx-auto h-full w-full overflow-hidden ${wide ? "" : "max-w-[calc(100dvh*9/16)] md:rounded-2xl"}`}>
        <video
          ref={player}
          src={open ? video.src : undefined}
          poster={video.poster}
          muted={muted}
          playsInline
          preload="none"
          onPlay={() => setPaused(false)}
          onPause={() => setPaused(true)}
          onLoadedMetadata={(e) => !house.tour && setEnd(e.currentTarget.duration)}
          aria-hidden="true"
          className={`absolute inset-0 size-full ${wide ? "object-contain" : "object-cover"}`}
        />

        {zone("Previous room", prev, "left-0 w-1/3")}
        {zone("Next room", next, "right-0 w-2/3")}

        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-black/60 to-transparent px-3 pt-3 pb-10">
          <div className="flex gap-1" aria-hidden="true">
            {parts.map((p, j) => (
              <span key={p.at} className="h-[3px] flex-1 overflow-hidden rounded-full bg-mud/35">
                <span className="block h-full origin-left bg-mud" style={{ transform: `scaleX(${bar(j)})` }} />
              </span>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold">{house.name}</p>
              <p className="text-xs text-mud/85" aria-live="polite">{parts[i].label}</p>
            </div>
            <div className="pointer-events-auto flex gap-1">
              <button onClick={toggle} aria-label={paused ? "Play" : "Pause"} className="grid size-11 place-items-center rounded-full hover:bg-white/10">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
                  {paused ? <path d="M3 1l10 6-10 6z" /> : <path d="M2 1h3.5v12H2zM8.5 1H12v12H8.5z" />}
                </svg>
              </button>
              <button onClick={() => setMuted(!muted)} aria-label={muted ? "Turn sound on" : "Mute"} className="grid size-11 place-items-center rounded-full hover:bg-white/10">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <path d="M2 7h3l4-3v10l-4-3H2z" fill="currentColor" />
                  {muted ? <path d="M12 7l4 4M16 7l-4 4" /> : <path d="M12 6.5a3.5 3.5 0 010 5M14 4.5a6 6 0 010 9" />}
                </svg>
              </button>
              <button onClick={onClose} aria-label="Close video tour" autoFocus className="grid size-11 place-items-center rounded-full hover:bg-white/10">
                <svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" /></svg>
              </button>
            </div>
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-3 bg-gradient-to-t from-black/70 to-transparent px-4 pt-16 pb-6">
          {finished && (
            <button onClick={() => seek(0)} className="btn border border-mud/60 text-mud hover:bg-white/10">Watch again</button>
          )}
          <EnquireButton message={house.message} house={"slug" in house ? String(house.slug) : ""} className="bg-mud text-forest-deep hover:bg-white">Ask about {house.name}</EnquireButton>
        </div>
      </div>
    </dialog>
  );
}
