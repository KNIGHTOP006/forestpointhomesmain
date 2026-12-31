"use client";

import Image from "next/image";
import { useState } from "react";
import type { House } from "@/content/site";
import type { Photo, Video } from "@/lib/media";
import EnquireButton from "./EnquireButton";
import Lightbox from "./Lightbox";
import StoryTour from "./StoryTour";

const file = (p: Photo) => decodeURIComponent(p.src.split("/").pop() ?? "");

/**
 * One house in the swipe deck: a portrait photo, room chips (from house.tour) that swap the photo,
 * and buttons to watch the story tour from the chosen room or ask on WhatsApp.
 * The photo opens the whole folder in the Lightbox. A room whose photo file is missing shows photo 1.
 */
export default function HouseCard({ house, photos, video }: { house: House; photos: Photo[]; video?: Video }) {
  const parts = house.tour?.parts ?? [];
  const [room, setRoom] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [story, setStory] = useState<number | null>(null);
  const prefix = parts[room]?.photo;
  const shown = Math.max(0, prefix ? photos.findIndex((p) => file(p).startsWith(prefix)) : 0);
  const photo = photos[shown];

  return (
    <article className="flex h-full flex-col">
      <button onClick={() => setOpen(shown)} aria-label={`Open ${house.name} photos`} className="relative aspect-[4/5] cursor-zoom-in overflow-hidden rounded-2xl bg-sand">
        <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 768px) 400px, 85vw" className="object-cover" />
        <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-forest-deep/70 to-transparent p-4 pt-14 text-white">
          <span className="eyebrow">{house.kind} · Sleeps {house.guests}</span>
          <span className="text-xs">{shown + 1} / {photos.length}</span>
        </span>
      </button>

      {parts.length > 1 && (
        <div role="group" aria-label={`Rooms in ${house.name}`} className="mt-4 flex flex-wrap gap-2">
          {parts.map((p, i) => (
            <button
              key={p.at}
              onClick={() => setRoom(i)}
              aria-pressed={i === room}
              className={`min-h-11 rounded-full border px-4 text-sm transition-colors ${
                i === room ? "border-forest bg-forest text-white" : "border-sand text-forest-deep hover:border-forest"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      )}

      <h3 className="mt-6 text-[28px] leading-tight font-medium md:text-[32px]">{house.name}</h3>
      <p className="mt-2 text-base leading-relaxed text-ink-soft">{house.blurb}</p>

      <div className="mt-auto flex flex-wrap gap-2 pt-6">
        {video && (
          <button onClick={() => setStory(parts[room]?.at ?? 0)} className="btn bg-forest text-white hover:bg-forest-deep">
            <svg width="12" height="12" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><path d="M3 1l10 6-10 6z" /></svg>
            {room === 0 ? "Watch tour" : "Watch this room"}
          </button>
        )}
        <EnquireButton message={house.message} house={house.slug} className="border border-forest text-forest-deep hover:bg-forest hover:text-white">
          Ask about {house.name}
        </EnquireButton>
      </div>

      <Lightbox title={house.name} photos={photos} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />
      {video && <StoryTour house={house} video={video} start={story} onClose={() => setStory(null)} />}
    </article>
  );
}
