"use client";

import { useState } from "react";
import { site } from "@/content/site";
import { covers, houseName, markRequest, nights, showDate, waNumber } from "@/lib/bookings";
import { db } from "@/lib/firebase";
import { houseLabel, replyText, requestHouses } from "@/lib/requests";
import { PageTitle, houses, type Ask, type Data } from "./Owner";

const badge: Record<Ask["status"], string> = { new: "bg-laterite text-mud", replied: "bg-sand text-forest-deep", booked: "bg-forest text-mud", dismissed: "bg-sand/50 text-ink-soft" };

/** Owner only: requests sent from the website's form, newest first, with whether those dates are free. */
export default function Requests({ data, open, book }: { data: Data; open: (id: string) => void; book: (r: Ask) => void }) {
  const [all, setAll] = useState(false);
  const slugs = houses.map((h) => h.slug); // read here, not at load: Owner.tsx imports this file
  const rows = data.requests.filter((r) => all || r.status === "new").sort((a, b) => (b.at?.toMillis() ?? 0) - (a.at?.toMillis() ?? 0));
  const live = data.bookings.filter((b) => b.status !== "cancelled");
  const takenOn = (house: string, n: string) => live.some((b) => b.houses.includes(house) && covers(b, n));

  /** "Free", "Taken: Solai Vana on Sat, 14 Feb", or for "any house" which houses are free for every night. */
  function availability(r: Ask) {
    const stay = nights(r.checkIn, r.checkOut);
    const wanted = requestHouses(r.house, slugs);
    if (!wanted.length) {
      const free = slugs.filter((h) => stay.every((n) => !takenOn(h, n)));
      return free.length ? { ok: true, text: `Free: ${free.map(houseName).join(", ")}` } : { ok: false, text: "All houses are taken on some of these nights" };
    }
    for (const h of wanted) {
      const n = stay.find((n) => takenOn(h, n));
      if (n) return { ok: false, text: `Taken: ${houseName(h)} on ${showDate(n)}` };
    }
    return { ok: true, text: "Free on these dates" };
  }

  return (
    <div className="grid gap-6">
      <PageTitle>Requests</PageTitle>
      <div className="flex gap-2" role="group" aria-label="Show">
        <button type="button" aria-pressed={!all} onClick={() => setAll(false)} className="chip">New</button>
        <button type="button" aria-pressed={all} onClick={() => setAll(true)} className="chip">All</button>
      </div>
      {!rows.length && <p className="card p-5 text-ink-soft">{all ? "No requests yet. They arrive here when guests use the form on the website." : "No new requests."}</p>}
      <ul className="grid gap-4 md:grid-cols-2">
        {rows.map((r) => {
          const free = availability(r);
          const n = nights(r.checkIn, r.checkOut).length;
          const sent = r.at ? new Date(r.at.toMillis()).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "";
          return (
            <li key={r.id} className="card grid content-start gap-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-lg font-semibold">{r.name}</strong>
                <span className={`rounded-full px-2.5 py-0.5 text-sm font-medium capitalize ${badge[r.status]}`}>{r.status}</span>
              </div>
              <p className="text-ink-soft">
                {showDate(r.checkIn)} → {showDate(r.checkOut)} · {n} {n === 1 ? "night" : "nights"} · {r.guests} guests
                <br />
                {houseLabel(r.house)} · {r.phone}
              </p>
              {r.note && <p className="rounded-xl bg-mud px-4 py-3">{r.note}</p>}
              <p className={`text-sm font-medium ${free.ok ? "text-forest" : "text-laterite"}`}>{free.text}</p>
              {sent && <p className="text-sm text-ink-soft">Sent {sent}</p>}
              <div className="flex flex-wrap gap-2 border-t border-sand/70 pt-3">
                <a
                  href={`https://wa.me/${waNumber(r.phone)}?text=${encodeURIComponent(replyText(r, site.name))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => r.status === "new" && markRequest(db, r.id, "replied")}
                  className="btn min-h-11 bg-forest px-4 text-mud"
                >
                  Reply on WhatsApp
                </a>
                {r.status === "booked" && r.bookingId ? (
                  <button type="button" onClick={() => open(r.bookingId!)} className="btn min-h-11 border border-forest/30 px-4 text-forest">Open booking</button>
                ) : (
                  <button type="button" onClick={() => book(r)} className="btn min-h-11 border border-forest/30 px-4 text-forest">Make booking</button>
                )}
                {(r.status === "new" || r.status === "replied") && (
                  <button type="button" onClick={() => markRequest(db, r.id, "dismissed")} className="btn min-h-11 px-4 text-ink-soft underline-offset-4 hover:underline">Dismiss</button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
