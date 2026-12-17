"use client";

import Image from "next/image";
import { Fragment, useEffect, useRef, type CSSProperties } from "react";
import { site } from "@/content/site";
import type { Photo } from "@/lib/media";

// Window shapes and card colours from the design.
const SHAPE = {
  arch: "rounded-[220px_220px_16px_16px]",
  leaf: "rounded-[0_70%_0_70%]",
  ridge: "rounded-2xl [clip-path:polygon(0_28%,14%_14%,30%_22%,48%_4%,66%_18%,82%_8%,100%_20%,100%_100%,0_100%)]",
} as const;
const TONE = ["bg-forest-deep text-mud", "bg-sand text-forest-deep", "bg-forest text-mud"];
const BODY = ["text-[#D3D9CB]", "text-ink-soft", "text-[#DCE3D2]"];

export default function StoryCards({ photos }: { photos: Photo[] }) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = root.current!;
    section.classList.add("fx"); // hide-then-reveal only once JS runs (see globals.css)
    const cards = [...section.querySelectorAll<HTMLElement>(".story-card")];

    // Shape forming + heading words: CSS transitions keyed off .is-in, added once.
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("is-in");
        io.unobserve(e.target);
      }),
      { threshold: 0.25 },
    );
    cards.forEach((c) => io.observe(c));

    // Depth: the photo trails the page by ~8%. Desktop pointers only, never with reduced motion.
    const ok = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    let frame = 0;
    const update = () => {
      frame = 0;
      if (!ok.matches) return;
      const vh = innerHeight;
      for (const c of cards) {
        const r = c.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) continue;
        c.querySelector<HTMLElement>(".story-depth")!.style.transform =
          `translate3d(0, ${((r.top + r.height / 2 - vh / 2) * -0.08).toFixed(1)}px, 0)`;
      }
    };
    const onScroll = () => { frame ||= requestAnimationFrame(update); };
    addEventListener("scroll", onScroll, { passive: true });
    update();
    return () => {
      io.disconnect();
      removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section ref={root} className="pad-x mx-auto flex max-w-[1328px] flex-col gap-7 py-24 md:py-[140px]">
      <div className="mb-6 text-center">
        <p className="eyebrow mb-3.5 text-label">{site.story.label}</p>
        <h2 className="text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.08] font-medium">{site.story.heading}</h2>
      </div>
      {site.story.cards.map((c, i) => {
        const photo = photos[i] ?? photos[0];
        return (
          <article key={c.title} className={`story-card ${TONE[i]} flex flex-wrap items-center gap-12 rounded-2xl p-6 md:sticky md:top-10 md:p-10`}>
            <div className="story-window h-[360px] flex-[1_1_360px] md:h-[460px]">
              <div className={`relative h-full overflow-hidden ${SHAPE[c.shape]}`}>
                <div className="story-depth absolute inset-x-0 -inset-y-[15%]">
                  <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 768px) 600px, 100vw" className="object-cover" />
                </div>
              </div>
            </div>
            <div className="flex-[1_1_360px]">
              <h3 className="mb-4 text-[clamp(1.75rem,3vw,2.25rem)] font-medium">
                {c.title.split(" ").map((w, j) => (
                  <Fragment key={j}>
                    {j > 0 && " "}
                    <span className="word" style={{ "--i": j } as CSSProperties}>{w}</span>
                  </Fragment>
                ))}
              </h3>
              <p className={`text-[17px] leading-[1.65] ${BODY[i]}`}>{c.body}</p>
            </div>
          </article>
        );
      })}
    </section>
  );
}
