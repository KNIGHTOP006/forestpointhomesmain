"use client";

import { collection, onSnapshot, query, where } from "firebase/firestore";
import { useEffect, useState, type ReactNode } from "react";
import { site } from "@/content/site";
import { covers, houseName, isUrgent, markFixed, received, rupees, showDate, toCsv, type Booking, type Cleaning, type Payment, type Problem } from "@/lib/bookings";
import { db } from "@/lib/firebase";
import type { Saved } from "@/lib/requests";
import BookingForm from "./BookingForm";
import Calendar from "./Calendar";
import Money from "./Money";
import Requests from "./Requests";

export type Row = Booking & { id: string };
export type Ask = Saved & { id: string; at?: { toMillis: () => number } };
export type Data = { bookings: Row[]; payments: Record<string, Payment>; cleaning: (Cleaning & { id: string })[]; problems: (Problem & { id: string })[]; requests: Ask[] };
type View = { name: "today" | "calendar" | "bookings" | "requests" | "money" | "form"; id?: string; checkIn?: string; send?: boolean; request?: Ask };

export const houses = site.houses.list;
/** One colour per house, used everywhere in the portal. Names are always shown too, so colour is never the only clue. */
export const tone: Record<string, string> = { "kasthuri-vana": "bg-forest text-mud", "solai-vana": "bg-laterite text-mud", "bangaru-vana": "bg-sand text-forest-deep" };
/** Today on this phone's clock, as "YYYY-MM-DD". */
export const today = () => new Date().toLocaleDateString("en-CA");

/** Keeps every booking, payment, clean and open problem up to date while the portal is open. The caretaker may not read payments, so their screen skips them. */
export function useData(money = true) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const parts: Partial<Data> = money ? {} : { payments: {}, requests: [] };
    function put<K extends keyof Data>(key: K, value: Data[K]) {
      parts[key] = value;
      if (Object.keys(parts).length === 5) setData({ ...parts } as Data);
    }
    const fail = (e: { code?: string }) => setError(`Could not load the bookings. Check your internet and reload the page. (${e.code ?? "unknown error"})`);
    const all = <T,>(snap: { docs: { id: string; data: () => unknown }[] }) => snap.docs.map((d) => ({ id: d.id, ...(d.data() as T) }));
    // shortcut: loads every booking ever made; fine for a few thousand, switch to a date-range query beyond that.
    const stop = [
      onSnapshot(collection(db, "bookings"), (s) => put("bookings", all<Booking>(s)), fail),
      money && onSnapshot(collection(db, "requests"), (s) => put("requests", all<Saved>(s)), fail),
      money && onSnapshot(collection(db, "payments"), (s) => put("payments", Object.fromEntries(s.docs.map((d) => [d.id, d.data() as Payment]))), fail),
      onSnapshot(collection(db, "cleaning"), (s) => put("cleaning", all<Cleaning>(s)), fail),
      onSnapshot(query(collection(db, "problems"), where("fixed", "==", false)), (s) => put("problems", all<Problem>(s)), fail),
    ];
    return () => stop.forEach((unsubscribe) => unsubscribe && unsubscribe());
  }, [money]);
  return { data, error };
}

const tabs = [["today", "Today"], ["calendar", "Calendar"], ["bookings", "Bookings"], ["requests", "Requests"], ["money", "Money"]] as const;

export default function Owner({ email, photos, onSignOut }: { email: string; photos: Record<string, string>; onSignOut: () => void }) {
  const { data, error } = useData();
  const [view, setView] = useState<View>({ name: "today" });
  const go = (next: View) => {
    setView(next);
    scrollTo({ top: 0 });
  };
  const open = (id: string, send = false) => go({ name: "form", id, send });
  const fresh = data?.requests.filter((r) => r.status === "new").length ?? 0;

  return (
    <div className="min-h-dvh pb-24 md:pb-0">
      <header className="pad-x flex items-center justify-between gap-3 py-4">
        <p className="eyebrow text-label">Forest Point · Owner</p>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-ink-soft sm:inline">{email}</span>
          <button type="button" onClick={onSignOut} className="btn min-h-11 px-4 text-forest underline-offset-4 hover:underline">Sign out</button>
        </div>
      </header>

      {/* Phones: a tab bar at the bottom, in thumb reach. Larger screens: a bar under the header. */}
      <nav aria-label="Owner portal" className="fixed inset-x-0 bottom-0 z-20 border-t border-sand bg-mud/95 backdrop-blur md:sticky md:top-0 md:border-t-0 md:border-b">
        <div className="pad-x mx-auto flex max-w-5xl items-center gap-1 py-2">
          {tabs.map(([name, label]) => {
            const here = view.name === name;
            return (
              <button key={name} type="button" aria-current={here ? "page" : undefined} onClick={() => go({ name })}
                className={`relative min-h-12 min-w-0 flex-1 rounded-full px-1 text-[13px] font-medium sm:px-3 sm:text-[15px] md:flex-none md:px-5 ${here ? "bg-forest-deep text-mud" : "text-forest-deep hover:bg-sand/50"}`}>
                {label}
                {name === "requests" && fresh > 0 && <span className="absolute top-1 right-1 grid min-w-5 place-items-center rounded-full bg-laterite px-1 text-[11px] leading-5 text-mud" aria-label={`, ${fresh} new`}>{fresh}</span>}
              </button>
            );
          })}
          <button type="button" aria-current={view.name === "form" && !view.id ? "page" : undefined} onClick={() => go({ name: "form" })}
            className="btn min-h-12 shrink-0 bg-laterite px-4 text-mud md:ml-auto" aria-label="New booking">
            <span aria-hidden className="text-xl leading-none">+</span><span className="hidden md:inline">New booking</span>
          </button>
        </div>
      </nav>

      <main id="main" tabIndex={-1} className="pad-x mx-auto max-w-5xl py-6 outline-none md:py-10">
        {error ? (
          <p role="alert" className="card p-5">{error}</p>
        ) : !data ? (
          <p role="status">Loading…</p>
        ) : view.name === "today" ? (
          <Today data={data} open={open} />
        ) : view.name === "calendar" ? (
          <Calendar data={data} open={open} add={(checkIn) => go({ name: "form", checkIn })} />
        ) : view.name === "bookings" ? (
          <Bookings data={data} open={open} />
        ) : view.name === "requests" ? (
          <Requests data={data} open={open} book={(request) => go({ name: "form", request })} />
        ) : view.name === "money" ? (
          <Money data={data} open={open} />
        ) : (
          <BookingForm key={view.id ?? `new-${view.checkIn}-${view.request?.id}`} data={data} photos={photos} id={view.id} checkIn={view.checkIn} request={view.request} send={view.send} open={open} done={() => go({ name: "bookings" })} />
        )}
      </main>
    </div>
  );
}

export function HouseTags({ slugs }: { slugs: string[] }) {
  return slugs.map((h) => (
    <span key={h} className={`rounded-full px-2.5 py-0.5 text-sm font-medium ${tone[h] ?? "bg-sage text-mud"}`}>{houseName(h)}</span>
  ));
}

export function PageTitle({ children, side }: { children: ReactNode; side?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{children}</h1>
      {side}
    </div>
  );
}

/** One booking as a card that opens it. */
export function StayButton({ b, data, open }: { b: Row; data: Data; open: (id: string) => void }) {
  const p = data.payments[b.id];
  const money = b.status !== "confirmed" ? "" : b.paid ? "Paid" : p ? `${rupees(p.total - received(p))} due` : "Not paid";
  return (
    <button type="button" onClick={() => open(b.id)} className="card grid w-full gap-2 p-4 text-left transition-shadow hover:shadow-md">
      <span className="flex flex-wrap items-center justify-between gap-2">
        <strong className="text-lg font-semibold">{b.status === "blocked" ? `Blocked${b.notes ? `: ${b.notes}` : ""}` : b.guest}</strong>
        {money && <span className={`rounded-full px-2.5 py-0.5 text-sm font-medium ${b.paid ? "bg-forest/10 text-forest" : "bg-laterite/10 text-laterite"}`}>{money}</span>}
        {b.status === "cancelled" && <span className="text-sm font-medium text-laterite">Cancelled</span>}
      </span>
      <span className="flex flex-wrap items-center gap-2">
        <HouseTags slugs={b.houses} />
        <span className="text-ink-soft">
          {showDate(b.checkIn)} → {showDate(b.checkOut)}
          {b.status === "confirmed" && ` · ${b.guests} guests`}
        </span>
      </span>
      {!!b.extras?.length && <span className="text-sm text-ink-soft">{b.extras.join(" · ")}</span>}
    </button>
  );
}

function Block({ title, empty, items }: { title: string; empty: string; items: ReactNode[] }) {
  return (
    <section className="grid content-start gap-3">
      <h2 className="eyebrow text-label">{title}</h2>
      {items.length ? <ul className="grid gap-3">{items}</ul> : <p className="card p-4 text-ink-soft">{empty}</p>}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="card grid gap-1 p-4">
      <span className="text-sm text-ink-soft">{label}</span>
      <span className="text-2xl font-semibold tracking-tight">{value}</span>
    </div>
  );
}

function Today({ data, open }: { data: Data; open: (id: string) => void }) {
  const day = today();
  const live = data.bookings.filter((b) => b.status !== "cancelled");
  const guests = live.filter((b) => b.status === "confirmed");
  const item = (b: Row) => <li key={b.id}><StayButton b={b} data={data} open={open} /></li>;
  const arriving = guests.filter((b) => b.checkIn === day);
  const leaving = guests.filter((b) => b.checkOut === day);
  const due = guests.filter((b) => !b.paid && b.checkOut >= day).sort((a, b) => a.checkIn.localeCompare(b.checkIn));
  const owed = due.reduce((sum, b) => sum + (data.payments[b.id] ? data.payments[b.id].total - received(data.payments[b.id]) : 0), 0);
  const busy = houses.filter((h) => guests.some((b) => b.houses.includes(h.slug) && covers(b, day))).length;

  const houseNow = houses.map((h) => {
    const b = live.find((b) => b.houses.includes(h.slug) && covers(b, day));
    const clean = data.cleaning.filter((c) => c.house === h.slug && c.due <= day && c.status !== "ready").sort((a, b) => b.due.localeCompare(a.due))[0];
    return (
      <li key={h.slug} className="card flex flex-wrap items-center justify-between gap-2 p-4">
        <HouseTags slugs={[h.slug]} />
        <span className="text-right">
          {!b ? <span className="text-ink-soft">Empty tonight</span> : b.status === "blocked" ? "Blocked" : `${b.guest}, ${b.guests} guests`}
          {clean && (
            <span className="block text-sm font-medium text-laterite">
              {clean.status === "cleaning" ? "Cleaning in progress" : "Needs cleaning"}
              {isUrgent(clean, data.bookings) && " · urgent, guests arrive at 2 PM"}
            </span>
          )}
        </span>
      </li>
    );
  });

  return (
    <div className="grid gap-8">
      <PageTitle>{showDate(day)}</PageTitle>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Arriving" value={arriving.length} />
        <Stat label="Leaving" value={leaving.length} />
        <Stat label="Houses booked tonight" value={`${busy} of ${houses.length}`} />
        <Stat label="Balance due" value={rupees(owed)} />
      </div>
      <div className="grid gap-8 md:grid-cols-2">
        <Block title="Arriving today · from 2 PM" empty="No one arrives today." items={arriving.map(item)} />
        <Block title="Leaving today · by 11 AM" empty="No one leaves today." items={leaving.map(item)} />
        <Block title="Houses tonight" empty="" items={houseNow} />
        <Block
          title="Problems reported"
          empty="No problems reported."
          items={data.problems.map((p) => (
            <li key={p.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
              <span className="grid gap-1"><HouseTags slugs={[p.house]} /> {p.note}</span>
              <button type="button" onClick={() => markFixed(db, p.id)} className="btn min-h-11 bg-forest px-4 text-mud">Mark fixed</button>
            </li>
          ))}
        />
      </div>
      <Block title="Balances due" empty="Every upcoming booking is paid." items={due.map(item)} />
    </div>
  );
}

function Bookings({ data, open }: { data: Data; open: (id: string) => void }) {
  const [search, setSearch] = useState("");
  const [when, setWhen] = useState("upcoming");
  const [house, setHouse] = useState("");
  const [unpaid, setUnpaid] = useState(false);
  const day = today();
  const words = search.trim().toLowerCase();

  const rows = data.bookings
    .filter((b) => (when === "all" ? true : when === "cancelled" ? b.status === "cancelled" : b.status !== "cancelled" && (when === "upcoming") === b.checkOut >= day))
    .filter((b) => !house || b.houses.includes(house))
    .filter((b) => !unpaid || (b.status === "confirmed" && !b.paid))
    .filter((b) => `${b.guest} ${b.notes} ${data.payments[b.id]?.phone ?? ""}`.toLowerCase().includes(words))
    .sort((a, b) => (when === "upcoming" ? 1 : -1) * a.checkIn.localeCompare(b.checkIn));

  function download() {
    const url = URL.createObjectURL(new Blob(["\ufeff" + toCsv(data.bookings, data.payments)], { type: "text/csv" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `forest-point-bookings-${day}.csv` });
    a.click();
    URL.revokeObjectURL(url);
  }

  const chip = (on: boolean, label: string, act: () => void) => (
    <button key={label} type="button" aria-pressed={on} onClick={act} className="chip shrink-0">{label}</button>
  );

  return (
    <div className="grid gap-6">
      <PageTitle side={<button type="button" onClick={download} className="btn min-h-11 border border-forest/30 px-4 text-forest">Download all</button>}>Bookings</PageTitle>
      <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, phone or notes" aria-label="Search name, phone or notes" className="field" />
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Show">
        {([["upcoming", "Upcoming"], ["past", "Past"], ["cancelled", "Cancelled"], ["all", "All"]] as const).map(([v, label]) => chip(when === v, label, () => setWhen(v)))}
        <span aria-hidden className="mx-1 w-px shrink-0 bg-sand" />
        {chip(unpaid, "Not fully paid", () => setUnpaid(!unpaid))}
      </div>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="House">
        {chip(!house, "All houses", () => setHouse(""))}
        {houses.map((h) => chip(house === h.slug, h.name, () => setHouse(h.slug)))}
      </div>
      <p role="status" className="text-sm text-ink-soft">{rows.length === 1 ? "1 booking" : `${rows.length} bookings`}</p>
      <ul className="grid gap-3 md:grid-cols-2">{rows.map((b) => <li key={b.id}><StayButton b={b} data={data} open={open} /></li>)}</ul>
    </div>
  );
}
