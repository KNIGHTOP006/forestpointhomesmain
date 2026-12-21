"use client";

import { useEffect, useRef, useState } from "react";
import type { House } from "@/content/site";
import type { Photo, Video } from "@/lib/media";
import HouseCard from "./HouseCard";

type Entry = { house: House; photos: Photo[]; video?: Video };

/**
 * Phones: the houses as a sideways swipe deck (native scroll-snap), the next card peeking in,
 * with dots below. md+: the same cards side by side in a grid.
 */
export default function HouseDeck({ houses }: { houses: Entry[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const cards = [...track.current!.children];
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setCurrent(cards.indexOf(e.target))),
      { root: track.current, threshold: 0.6 },
    );
    cards.forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, []);

  const go = (i: number) => {
    const smooth = matchMedia("(prefers-reduced-motion: no-preference)").matches;
    track.current!.scrollTo({ left: (track.current!.children[i] as HTMLElement).offsetLeft - track.current!.offsetLeft, behavior: smooth ? "smooth" : "auto" });
  };

  return (
    <div aria-roledescription="carousel" aria-label="The houses">
      {/* The track bleeds to the screen edges on phones; its padding matches .pad-x so card 1 lines up with the heading. */}
      <div
        ref={track}
        className="-mx-[clamp(20px,4vw,56px)] flex snap-x snap-mandatory scroll-px-[clamp(20px,4vw,56px)] gap-3 overflow-x-auto px-[clamp(20px,4vw,56px)] pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-3 md:gap-8 md:overflow-visible md:px-0"
      >
        {houses.map((h, i) => (
          <div
            key={h.house.slug}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${houses.length}: ${h.house.name}`}
            className="w-[85%] shrink-0 snap-start md:w-auto"
          >
            <HouseCard {...h} />
          </div>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-center gap-1 md:hidden">
        {houses.map((h, i) => (
          <button
            key={h.house.slug}
            onClick={() => go(i)}
            aria-label={`Show ${h.house.name}`}
            aria-current={i === current}
            className="grid size-11 place-items-center"
          >
            <span className={`block h-2 rounded-full transition-all ${i === current ? "w-6 bg-forest" : "w-2 bg-sand"}`} />
          </button>
        ))}
        <span className="ml-2 text-xs text-ink-soft" aria-hidden="true">{current + 1} / {houses.length}</span>
      </div>
    </div>
  );
}
