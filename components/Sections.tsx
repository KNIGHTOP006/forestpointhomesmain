// The homepage bands with no behaviour of their own. All text comes from content/site.ts.
import Image from "next/image";
import { site } from "@/content/site";
import type { Photo } from "@/lib/media";
import EnquireButton from "./EnquireButton";

export function Intro() {
  return (
    <section className="pad-x flex flex-col items-center gap-5 py-24 text-center md:py-[140px]">
      <svg width="44" height="44" viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" className="text-sage">
        <path d="M22 40V14" />
        <path d="M22 22c-6-1-11-6-11-13 7 0 11 5 11 13z" />
        <path d="M22 28c6-1 11-6 11-13-7 0-11 5-11 13z" />
      </svg>
      <p className="eyebrow text-label">{site.intro.label}</p>
      <h2 className="max-w-[760px] text-[clamp(1.875rem,3.4vw,2.75rem)] leading-[1.2] font-medium">{site.intro.heading}</h2>
      <p className="max-w-[620px] text-lg leading-[1.65] text-ink-soft">{site.intro.body}</p>
    </section>
  );
}

export function HousesHeading() {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
      <div>
        <p className="eyebrow mb-3.5 text-label">{site.houses.label}</p>
        <h2 className="text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.08] font-medium tracking-[-0.01em]">
          {site.houses.heading[0]}<br />{site.houses.heading[1]}
        </h2>
      </div>
      <p className="max-w-[380px] text-base leading-relaxed text-ink-soft">{site.houses.body}</p>
    </div>
  );
}

/** Each land item shows the photo in public/images/land whose name starts with its `photo` key (e.g. lawn.webp), if there is one. */
/** The photo whose file name, after any leading number, starts with `key` (e.g. "lawn" → lawn.webp, 05-lawn.jpg). */
const photoFor = (photos: Photo[], key: string) =>
  photos.find((p) => decodeURIComponent(p.src.split("/").pop() ?? "").replace(/^\d+[-_ ]*/, "").startsWith(key));

export function Land({ map, photos }: { map: Photo; photos: Photo[] }) {
  return (
    <section id="land" className="pad-x bg-forest-deep py-24 text-mud md:py-[140px]">
      <div className="mx-auto max-w-[1328px]">
        <p className="eyebrow mb-3.5 text-[#B9C7A8]">{site.land.label}</p>
        <h2 className="mb-14 max-w-[760px] text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.08] font-medium">{site.land.heading}</h2>
        <div className="relative mb-10 aspect-[4/3] overflow-hidden rounded-2xl bg-forest md:mb-14 md:aspect-[16/8]">
          <Image src={map.src} alt={site.land.mapAlt} fill sizes="(min-width: 1328px) 1216px, 100vw" className="object-cover" />
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] gap-x-10">
          {site.land.items.map((it) => {
            const photo = photoFor(photos, it.photo);
            return (
              // Phones: a compact row, square photo left of the text. md+: photo under the text.
              <div key={it.title} className="flex items-start gap-4 border-t border-mud/25 py-5 md:flex-col md:gap-0 md:py-6">
                {photo && (
                  <div className="relative size-24 shrink-0 overflow-hidden rounded-xl md:order-last md:mt-4 md:aspect-[3/2] md:size-auto md:w-full md:max-w-[200px]">
                    <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 768px) 200px, 96px" className="object-cover" />
                  </div>
                )}
                <div>
                  <h3 className="mb-1.5 text-lg font-medium md:mb-2 md:text-xl">{it.title}</h3>
                  <p className="text-[15px] leading-relaxed text-[#D3D9CB]">{it.body}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function Nearby({ photos }: { photos: Photo[] }) {
  return (
    <section id="nearby" className="pad-x bg-forest py-24 text-mud md:py-[120px]">
      <div className="mx-auto max-w-[1328px]">
        <p className="eyebrow mb-3.5 text-center text-[#CFD9C2]">{site.nearby.label}</p>
        <h2 className="mb-12 text-center text-[clamp(1.875rem,3.4vw,2.75rem)] font-medium">{site.nearby.heading}</h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] gap-5">
          {site.nearby.places.map((p) => {
            const photo = photoFor(photos, p.photo); // no matching file: text-only card, never another place's photo
            return (
              <div key={p.name} className="rounded-2xl bg-[#E4E3CC] p-5 text-forest-deep">
                <p className="eyebrow text-forest">{p.tag}</p>
                <h3 className="mt-2 text-[22px] font-medium">{p.name}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">{p.body}</p>
                {photo && (
                  <div className="relative mt-4 aspect-[4/3] overflow-hidden rounded-[10px]">
                    <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 1328px) 300px, (min-width: 640px) 50vw, 100vw" className="object-cover" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function GoodToKnow() {
  return (
    <section className="pad-x mx-auto max-w-[1328px] py-24 md:py-[120px]">
      <p className="eyebrow mb-3.5 text-label">{site.goodToKnow.label}</p>
      <h2 className="mb-10 text-[clamp(1.875rem,3.4vw,2.75rem)] font-medium">{site.goodToKnow.heading}</h2>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] gap-x-10 text-[15px] leading-relaxed">
        {site.goodToKnow.items.map((it) => (
          <div key={it.title} className="border-t border-sand py-5">
            <strong className="font-semibold">{it.title}</strong>
            <br />
            {it.body}
          </div>
        ))}
      </div>
    </section>
  );
}

export function EnquiryBand() {
  return (
    <section className="pad-x pb-24 md:pb-[120px]">
      <div className="mx-auto flex max-w-[1328px] flex-wrap items-center justify-between gap-8 rounded-2xl bg-laterite p-[clamp(40px,6vw,88px)] text-white">
        <div className="max-w-[640px]">
          <h2 className="mb-3.5 text-[clamp(2.25rem,4vw,3.25rem)] leading-[1.08] font-medium">{site.enquiry.heading}</h2>
          <p className="text-[17px] leading-relaxed text-[#F7E6DA]">{site.enquiry.body}</p>
        </div>
        <div className="flex flex-col gap-3">
          <EnquireButton className="bg-white text-forest-deep hover:bg-mud">{site.enquiry.datesCta}</EnquireButton>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  const links = [
    { href: site.location.mapsUrl, label: site.location.text },
    { href: `tel:${site.contact.tel}`, label: site.contact.phone },
    { href: `mailto:${site.contact.email}`, label: site.contact.email },
    { href: `https://instagram.com/${site.contact.instagram}`, label: `Instagram @${site.contact.instagram}` },
  ];
  return (
    <footer className="pad-x bg-forest-deep pt-20 pb-10 text-mud">
      <div className="mx-auto flex max-w-[1328px] flex-wrap justify-between gap-12">
        <div>
          <p className="mb-3 text-[22px] font-semibold tracking-[0.14em]">{site.wordmark}</p>
          <p className="text-[15px] text-[#C9D2BF]">{site.tagline}</p>
        </div>
        <div className="flex flex-col text-[15px]">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="py-2.5 underline-offset-4 hover:underline">{l.label}</a>
          ))}
        </div>
      </div>
      <p className="mx-auto mt-14 max-w-[1328px] text-[13px] text-[#AEB9A4]">
        © {new Date().getFullYear()} {site.name} · {site.domain}
      </p>
    </footer>
  );
}
