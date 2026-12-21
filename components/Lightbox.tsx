"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import type { Photo } from "@/lib/media";

/**
 * Full-screen viewer on the native <dialog>: it traps focus and closes on Escape by itself.
 * Adds arrow keys and swipe. `index` null = closed.
 */
export default function Lightbox({
  title, photos, index, onIndex, onClose,
}: { title: string; photos: Photo[]; index: number | null; onIndex: (i: number) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const startX = useRef<number | null>(null);
  const n = photos.length;
  const go = (step: number) => index !== null && onIndex((index + step + n) % n);

  useEffect(() => {
    const d = dialog.current!;
    if (index !== null && !d.open) d.showModal();
    if (index === null && d.open) d.close();
  }, [index]);

  const photo = index === null ? null : photos[index];
  return (
    <dialog
      ref={dialog}
      aria-label={`${title} photos`}
      onClose={onClose}
      onKeyDown={(e) => {
        if (e.target instanceof HTMLVideoElement) return; // arrows seek inside a focused video
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      }}
      onPointerDown={(e) => { startX.current = e.target instanceof HTMLVideoElement ? null : e.clientX; }} // dragging the video's scrubber is not a swipe
      onPointerUp={(e) => {
        const dx = startX.current === null ? 0 : e.clientX - startX.current;
        startX.current = null;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-forest-deep p-0 text-mud backdrop:bg-transparent"
    >
      {photo && (
        <div className="flex h-full flex-col">
          <div className="pad-x flex items-center justify-between py-4">
            <p className="text-sm">{title} · {photo.video ? "Video tour" : `${index! + 1} / ${n}`}</p>
            <button onClick={onClose} className="btn bg-mud text-forest-deep" autoFocus>Close</button>
          </div>
          <div className="relative flex-1 touch-pan-y select-none">
            {photo.video ? (
              // Unmounts on close or Next, which stops playback.
              <video key={photo.video} src={photo.video} poster={photo.src} aria-label={photo.alt} controls autoPlay playsInline className="absolute inset-0 size-full object-contain" />
            ) : (
              <Image src={photo.src} alt={photo.alt} fill sizes="100vw" className="object-contain" draggable={false} />
            )}
          </div>
          {n > 1 && (
            <div className="flex justify-center gap-3 py-4">
              <button onClick={() => go(-1)} aria-label="Previous photo" className="btn bg-mud/15 text-mud">‹ Previous</button>
              <button onClick={() => go(1)} aria-label="Next photo" className="btn bg-mud/15 text-mud">Next ›</button>
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
