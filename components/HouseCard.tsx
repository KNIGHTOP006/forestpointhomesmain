"use client";

import Image from "next/image";
import { useState } from "react";
import type { House } from "@/content/site";
import type { Photo, Video } from "@/lib/media";
import EnquireButton from "./EnquireButton";
import Lightbox from "./Lightbox";

/**
 * Photo rules: file 1 = main photo, file 2 = where the inset card starts, files 3–6 = photo row.
 * 1 photo hides the inset card and row; fewer than 6 shrinks the row. Every file is in the lightbox.
 * A video takes the row's first tile and plays as the lightbox's last item; the inset card stays photos only.
 */
export default function HouseCard({ house, photos, video, large = false }: { house: House; photos: Photo[]; video?: Video; large?: boolean }) {
  const [inset, setInset] = useState(1);
  const [open, setOpen] = useState<number | null>(null);
  const n = photos.length;
  const row = photos.slice(2, video ? 5 : 6);
  const tour = video && { src: video.poster ?? photos[0].src, alt: `${house.name}, video tour`, video: video.src };
  const items = tour ? [...photos, tour] : photos;

  return (
    <article className={large ? "" : "flex flex-col"}>
      <div className={`relative overflow-hidden rounded-2xl ${large ? "h-[420px] md:h-[620px]" : "h-[360px] md:h-[420px]"}`}>
        <button onClick={() => setOpen(0)} aria-label={`Open ${house.name} photos`} className="absolute inset-0 cursor-zoom-in">
          <Image src={photos[0].src} alt={photos[0].alt} fill sizes={large ? "(min-width: 1328px) 1216px, 100vw" : "(min-width: 1140px) 600px, 100vw"} className="object-cover" />
        </button>
        <p className={`eyebrow pointer-events-none absolute text-white ${large ? "bottom-7 left-7" : "bottom-6 left-6"}`}>{house.kind}</p>
        {n > 1 && (
          <div className="absolute right-3 bottom-3 w-[150px] rounded-[14px] bg-mud p-2 md:right-4 md:bottom-4 md:w-[210px]">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[10px]">
              <Image src={photos[inset].src} alt={photos[inset].alt} fill sizes="(min-width: 768px) 210px, 150px" className="object-cover" />
            </div>
            <div className="mx-1 mt-2 flex items-center justify-between">
              <span className="text-xs text-ink-soft" aria-live="polite">{inset + 1} / {n}</span>
              <span className="flex gap-1.5">
                <button onClick={() => setInset((inset - 1 + n) % n)} aria-label="Previous photo" className="size-11 rounded-full bg-forest text-lg text-white">‹</button>
                <button onClick={() => setInset((inset + 1) % n)} aria-label="Next photo" className="size-11 rounded-full bg-forest text-lg text-white">›</button>
              </span>
            </div>
          </div>
        )}
      </div>

      {(row.length > 0 || tour) && (
        <div className={`mt-3 grid gap-3 ${large ? "grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))]" : "grid-cols-[repeat(auto-fit,minmax(min(100%,130px),1fr))]"}`}>
          {tour && (
            <button onClick={() => setOpen(n)} aria-label={`Play ${house.name} video tour`} className="group relative aspect-[4/3] overflow-hidden rounded-xl">
              <Image src={tour.src} alt="" fill sizes={large ? "(min-width: 768px) 300px, 50vw" : "(min-width: 768px) 150px, 50vw"} className="object-cover" />
              <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-forest-deep/40 text-mud transition-colors group-hover:bg-forest-deep/55">
                <span className="grid size-11 place-items-center rounded-full bg-mud text-forest-deep" aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor"><path d="M3 1l10 6-10 6z" /></svg>
                </span>
                <span className="eyebrow">Video tour</span>
              </span>
            </button>
          )}
          {row.map((p, i) => (
            <button key={p.src} onClick={() => setOpen(i + 2)} aria-label={`Open photo: ${p.alt}`} className="relative aspect-[4/3] cursor-zoom-in overflow-hidden rounded-xl">
              <Image src={p.src} alt={p.alt} fill sizes={large ? "(min-width: 768px) 300px, 50vw" : "(min-width: 768px) 150px, 50vw"} className="object-cover" />
            </button>
          ))}
        </div>
      )}

      {large ? (
        <div className="flex flex-wrap gap-10 border-b border-sand pt-10 pb-[72px]">
          <div className="flex-[1_1_380px]">
            <h3 className="mb-3 text-[40px] font-medium tracking-[-0.01em]">{house.name}</h3>
            <p className="mb-7 max-w-[460px] text-[17px] leading-relaxed text-ink-soft">{house.blurb}</p>
            <EnquireButton message={house.message} className="bg-forest text-white hover:bg-forest-deep">Ask about {house.name}</EnquireButton>
          </div>
          <ul className="flex-[1_1_380px] text-[15px]">
            {house.features?.map((f) => <li key={f} className="border-t border-sand py-3.5">{f}</li>)}
          </ul>
        </div>
      ) : (
        <>
          <h3 className="mt-7 mb-2.5 text-[32px] font-medium">{house.name}</h3>
          <p className="mb-6 text-base leading-relaxed text-ink-soft">{house.blurb}</p>
          <EnquireButton message={house.message} className="mt-auto self-start border border-forest text-forest-deep hover:bg-forest hover:text-white">
            Ask about {house.name}
          </EnquireButton>
        </>
      )}

      <Lightbox title={house.name} photos={items} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />
    </article>
  );
}
