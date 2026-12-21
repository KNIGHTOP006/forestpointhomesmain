import Header from "@/components/Header";
import Hero from "@/components/Hero";
import HouseCard from "@/components/HouseCard";
import Loader from "@/components/Loader";
import { EnquiryBand, Footer, GoodToKnow, HousesHeading, Intro, Land, Nearby } from "@/components/Sections";
import StoryCards from "@/components/StoryCards";
import { site } from "@/content/site";
import { getPhotos, getVideo } from "@/lib/media";

// Runs before the hero paints (it is the first thing in <body>'s page content), on this page
// only. The loader plays once per session, only with JS and without reduced motion. The 2s timer
// and skip listeners are a backstop for before React has loaded (or if it never does);
// normally Loader.tsx ends it by 1.8s.
const boot = `(function(){var d=document.documentElement;try{if(!sessionStorage.getItem('fp-loader')&&matchMedia('(prefers-reduced-motion: no-preference)').matches){sessionStorage.setItem('fp-loader','1');d.setAttribute('data-loader','');var e=function(){d.removeAttribute('data-loader')};setTimeout(e,2000);addEventListener('pointerdown',e,{once:true});addEventListener('keydown',e,{once:true})}}catch(x){}})()`;

export default function Home() {
  const [large, ...small] = site.houses.list.map((h) => ({ house: h, photos: getPhotos(h.slug, h.name), video: getVideo(h.slug) }));
  const land = getPhotos("land");

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: boot }} />
      <Header />
      <main id="main" tabIndex={-1} className="outline-none">
        <Loader>
          <Hero photo={getPhotos("hero", site.name)[0]} video={getVideo("hero")?.src} />
        </Loader>
        <Intro />
        <section id="houses" className="pad-x mx-auto max-w-[1328px] pb-24 md:pb-[140px]">
          <HousesHeading />
          <HouseCard {...large} large />
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,520px),1fr))] gap-8 pt-[72px]">
            {small.map((h) => <HouseCard key={h.house.slug} {...h} />)}
          </div>
        </section>
        <Land map={land.find((p) => p.src.includes("map")) ?? land[0]} />
        <StoryCards photos={getPhotos("story")} />
        <Nearby photos={getPhotos("nearby")} />
        <GoodToKnow />
        <EnquiryBand />
      </main>
      <Footer />
    </>
  );
}
