import { site } from "@/content/site";
import EnquireButton from "./EnquireButton";
import Menu from "./Menu";

export default function Header() {
  return (
    <header className="enter-down pad-x absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-4 py-7">
      <a href="#top" className="whitespace-nowrap text-base font-semibold tracking-[0.14em] text-mud md:text-xl">{site.wordmark}</a>
      <nav aria-label="Main" className="hidden items-center gap-1 rounded-full bg-mud/92 py-1.5 pr-1.5 pl-5 md:flex">
        {site.nav.map((l) => (
          <a key={l.href} href={l.href} className="px-2.5 py-3 text-sm font-medium text-forest-deep hover:text-laterite">{l.label}</a>
        ))}
        <EnquireButton className="ml-2 bg-forest text-white hover:bg-forest-deep">{site.hero.cta}</EnquireButton>
      </nav>
      <Menu />
    </header>
  );
}
