import Image from "next/image";
import { Fragment, type CSSProperties } from "react";
import { site } from "@/content/site";
import type { Photo, Video } from "@/lib/media";
import EnquireButton from "./EnquireButton";
import HeroVideo, { DriftPause } from "./HeroVideo";
import PropertyTour from "./PropertyTour";

const words = site.hero.title.split(" ");
const order = (i: number) => ({ "--i": i }) as CSSProperties; // stagger slot for the CSS entrance

/** `video`: optional .mp4/.webm from public/images/hero; `photo` is then its poster (and the fallback).
 *  `tour`: optional property tour from public/images/property, opened by a hero button. */
export default function Hero({ photo, video, tour }: { photo: Photo; video?: string; tour?: Video }) {
  return (
    <section id="top" className="relative flex h-svh min-h-[560px] items-end overflow-hidden bg-forest">
      <div className="hero-photo absolute inset-0">
        <Image src={photo.src} alt={photo.alt} fill preload sizes="100vw" className="object-cover" />
        {video && (
          <video id="hero-video" src={video} poster={photo.src} muted loop playsInline preload="metadata" aria-hidden="true" className="absolute inset-0 size-full object-cover" />
        )}
      </div>
      {/* Bottom shade for the headline (design) + top shade so the wordmark reads on a bright sky. */}
      <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(20,32,23,.88),rgba(20,32,23,.6)_30%,rgba(20,32,23,0)_65%),linear-gradient(to_bottom,rgba(20,32,23,.45),rgba(20,32,23,0)_22%)]" />
      <div className="hero-text pad-x relative max-w-[900px] pb-16 md:pb-[72px]">
        <h1 className="enter-words text-[clamp(2.5rem,6vw,5rem)] leading-[1.02] font-display font-semibold tracking-[-0.01em] text-mud [text-shadow:0_1px_3px_rgba(0,0,0,.5),0_4px_28px_rgba(0,0,0,.45)]">
          {words.map((w, i) => (
            <Fragment key={i}>
              {i > 0 && " "}
              <span className="word" style={order(i)}>{w}</span>
            </Fragment>
          ))}
        </h1>
        <p className="enter-rise mt-5 mb-8 max-w-[560px] text-lg leading-normal text-mud md:text-[19px] [text-shadow:0_1px_12px_rgba(0,0,0,.55)]" style={order(words.length + 1)}>
          {site.hero.subtitle}
        </p>
        <div className="enter-rise flex flex-wrap gap-3" style={order(words.length + 3)}>
          <EnquireButton className="bg-mud text-forest-deep hover:bg-white">{site.hero.cta}</EnquireButton>
          <a href="#houses" className="btn border border-white/60 text-white hover:bg-white/10">{site.hero.secondary}</a>
          {tour && <PropertyTour video={tour} />}
        </div>
      </div>
      {video ? <HeroVideo /> : <DriftPause />}
    </section>
  );
}
