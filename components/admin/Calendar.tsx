"use client";

import { useState } from "react";
import { houseName, showDate } from "@/lib/bookings";
import { MonthSwitch, monthName } from "./Money";
import { HouseTags, PageTitle, houses, today, tone, type Data } from "./Owner";

export const addDays = (day: string, n: number) => {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const between = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

/** Full Monday-to-Sunday weeks covering the month, as lists of "YYYY-MM-DD". */
export function weeksOf(month: string) {
  const first = `${month}-01`;
  let day = addDays(first, -((new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7));
  const weeks: string[][] = [];
  while (weeks.length === 0 || day.slice(0, 7) === month) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(day, i)));
    day = addDays(day, 7);
  }
  return weeks;
}

/** A month like a wall calendar: one row per house in every week, and each stay a bar across its nights. Tap a bar to open it, or an empty day to book it. */
export default function Calendar({ data, open, add }: { data: Data; open: (id: string) => void; add: (checkIn: string) => void }) {
  const now = today();
  const [month, setMonth] = useState(now.slice(0, 7));
  const live = data.bookings.filter((b) => b.status !== "cancelled");

  return (
    <div className="grid gap-5">
      <PageTitle side={<MonthSwitch month={month} set={setMonth} />}><span aria-live="polite">{monthName(month)}</span></PageTitle>
      <p className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">Rows: <HouseTags slugs={houses.map((h) => h.slug)} /> · Tap an empty day to add a booking.</p>

      <div className="card overflow-hidden">
        <div aria-hidden className="grid grid-cols-7 border-b border-sand/70 py-2 text-center">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d} className="eyebrow text-label">{d}</span>)}
        </div>
        {weeksOf(month).map((week) => (
          <div key={week[0]} className="grid grid-cols-7 gap-y-1 border-b border-sand/70 pb-2 last:border-b-0" style={{ gridTemplateRows: `auto repeat(${houses.length}, 2.5rem)` }}>
            {week.map((day, i) => (
              <button
                key={day}
                type="button"
                onClick={() => add(day)}
                aria-label={`New booking from ${showDate(day)}`}
                className={`flex justify-center border-sand/50 pt-1.5 hover:bg-mud/60 ${i ? "border-l" : ""} ${day.slice(0, 7) !== month ? "text-ink-soft/50" : ""}`}
                style={{ gridColumn: i + 1, gridRow: `1 / span ${houses.length + 1}` }}
              >
                <span className={`grid size-7 place-items-center rounded-full text-sm ${day === now ? "bg-laterite font-semibold text-mud" : ""}`}>{Number(day.slice(8))}</span>
              </button>
            ))}
            {houses.flatMap((h, lane) =>
              live
                .filter((b) => b.houses.includes(h.slug) && b.checkIn <= week[6] && b.checkOut > week[0])
                .map((b) => {
                  const start = Math.max(0, between(week[0], b.checkIn));
                  const end = Math.min(7, between(week[0], b.checkOut));
                  const label = b.status === "blocked" ? "Blocked" : b.guest;
                  return (
                    <button
                      key={`${b.id}-${h.slug}`}
                      type="button"
                      onClick={() => open(b.id)}
                      aria-label={`${houseName(h.slug)}: ${label}, ${showDate(b.checkIn)} to ${showDate(b.checkOut)}`}
                      title={`${houseName(h.slug)}: ${label}`}
                      className={`relative z-10 mx-0.5 truncate px-2 text-left text-xs font-medium hover:brightness-110 sm:text-sm ${tone[h.slug]} ${b.status === "blocked" ? "opacity-60" : ""}
                        ${b.checkIn >= week[0] ? "rounded-l-lg" : ""} ${b.checkOut <= addDays(week[6], 1) ? "rounded-r-lg" : ""}`}
                      style={{ gridColumn: `${start + 1} / ${end + 1}`, gridRow: lane + 2 }}
                    >
                      {label}
                    </button>
                  );
                }),
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
