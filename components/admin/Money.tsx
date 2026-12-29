"use client";

import { useState } from "react";
import { monthSummary, rupees } from "@/lib/bookings";
import { HouseTags, PageTitle, StayButton, houses, today, tone, type Data } from "./Owner";

export const monthName = (month: string) => new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
export function addMonths(month: string, by: number) {
  const d = new Date(`${month}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + by);
  return d.toISOString().slice(0, 7);
}

export function MonthSwitch({ month, set }: { month: string; set: (m: string) => void }) {
  const now = today().slice(0, 7);
  return (
    <div className="flex items-center gap-1">
      {month !== now && <button type="button" onClick={() => set(now)} className="btn min-h-11 px-4 text-forest">Today</button>}
      <button type="button" onClick={() => set(addMonths(month, -1))} aria-label="Previous month" className="btn min-h-11 w-11 border border-forest/30 p-0 text-forest">‹</button>
      <button type="button" onClick={() => set(addMonths(month, 1))} aria-label="Next month" className="btn min-h-11 w-11 border border-forest/30 p-0 text-forest">›</button>
    </div>
  );
}

/** Owner only: money received, what is still due, and how full each house was, month by month. */
export default function Money({ data, open }: { data: Data; open: (id: string) => void }) {
  const [month, setMonth] = useState(today().slice(0, 7));
  const s = monthSummary(data.bookings, data.payments, month);
  const stays = data.bookings.filter((b) => b.status === "confirmed" && b.checkIn.startsWith(month)).sort((a, b) => a.checkIn.localeCompare(b.checkIn));

  return (
    <div className="grid gap-8">
      <PageTitle side={<MonthSwitch month={month} set={setMonth} />}><span aria-live="polite">{monthName(month)}</span></PageTitle>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <div className="card col-span-2 grid gap-1 bg-forest-deep p-5 text-mud md:col-span-1">
          <span className="text-sm opacity-80">Received this month</span>
          <span className="text-3xl font-semibold tracking-tight">{rupees(s.received)}</span>
        </div>
        <div className="card grid gap-1 p-5">
          <span className="text-sm text-ink-soft">Still due</span>
          <span className="text-2xl font-semibold tracking-tight">{rupees(s.due)}</span>
        </div>
        <div className="card grid gap-1 p-5">
          <span className="text-sm text-ink-soft">Stays starting</span>
          <span className="text-2xl font-semibold tracking-tight">{s.stays}</span>
        </div>
      </div>

      <section className="card grid gap-4 p-5">
        <h2 className="eyebrow text-label">Nights booked</h2>
        {houses.map((h) => {
          const n = s.nights[h.slug] ?? 0;
          return (
            <div key={h.slug} className="grid gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <HouseTags slugs={[h.slug]} />
                <span className="text-sm">{n} of {s.days} nights · {Math.round((n / s.days) * 100)}%</span>
              </div>
              <div aria-hidden className="h-2 rounded-full bg-sand/50">
                <div className={`h-full rounded-full ${tone[h.slug]}`} style={{ width: `${(n / s.days) * 100}%` }} />
              </div>
            </div>
          );
        })}
      </section>

      <section className="grid gap-3">
        <h2 className="eyebrow text-label">Stays starting in {monthName(month)}</h2>
        {stays.length ? <ul className="grid gap-3 md:grid-cols-2">{stays.map((b) => <li key={b.id}><StayButton b={b} data={data} open={open} /></li>)}</ul> : <p className="card p-4 text-ink-soft">No stays start this month.</p>}
      </section>
    </div>
  );
}
