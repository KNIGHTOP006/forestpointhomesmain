"use client";

import { useRef } from "react";
import { site } from "@/content/site";
import EnquireButton from "./EnquireButton";

// Phones only. Native popover: the browser closes it on Esc and on a tap outside; picking a link closes it too.
export default function Menu() {
  const nav = useRef<HTMLElement>(null);
  return (
    <div className="md:hidden">
      <button popoverTarget="fp-menu" className="btn bg-mud/92 text-forest-deep">Menu</button>
      <nav
        ref={nav}
        id="fp-menu"
        popover="auto"
        aria-label="Main"
        onClick={(e) => (e.target as HTMLElement).closest("a") && nav.current?.hidePopover()}
        className="menu-pop w-72flex-col gap-1 rounded-2xl bg-mud p-3 text-forest-deep shadow-lg [&:popover-open]:flex"
      >
        {site.nav.map((l) => (
          <a key={l.href} href={l.href} className="flex min-h-12 items-center rounded-full px-4 font-medium hover:text-laterite">{l.label}</a>
        ))}
        <EnquireButton className="mt-2 bg-forest text-white">{site.hero.cta}</EnquireButton>
      </nav>
    </div>
  );
}
