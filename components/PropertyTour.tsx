"use client";

import { useState } from "react";
import { site } from "@/content/site";
import type { Video } from "@/lib/media";
import StoryTour from "./StoryTour";

/** Hero button that opens the drone tour of the whole property in the story player. */
export default function PropertyTour({ video }: { video: Video }) {
  const [start, setStart] = useState<number | null>(null);
  return (
    <>
      <button onClick={() => setStart(0)} className="btn border border-white/60 text-white hover:bg-white/10">
        <svg width="12" height="12" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><path d="M3 1l10 6-10 6z" /></svg>
        {site.hero.tourButton}
      </button>
      <StoryTour house={site.tour} video={video} start={start} onClose={() => setStart(null)} wide />
    </>
  );
}
