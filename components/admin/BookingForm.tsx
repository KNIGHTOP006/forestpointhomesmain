"use client";

import { useEffect, useState, type ReactNode } from "react";
import { EXTRAS, SOURCES, markRequest, addPayment, cancelBooking, covers, houseName, nights, received, rupees, samePhone, saveBooking, shareText, showDate, type Stay } from "@/lib/bookings";
import { db } from "@/lib/firebase";
import { weeksOf } from "./Calendar";
import { MonthSwitch, monthName } from "./Money";
import GuestSend from "./GuestSend";
import { requestHouses } from "@/lib/requests";
import { HouseTags, PageTitle, houses, today, type Ask, type Data } from "./Owner";

const message = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Please try again.");

function Card({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
  return (
    <section id={id} tabIndex={id ? -1 : undefined} className="card grid scroll-mt-24 gap-4 p-5 outline-none">
      <h2 className="eyebrow text-label">{title}</h2>
      {children}
    </section>
  );
}

function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="grid gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="text-sm text-ink-soft">{hint}</span>}
    </label>
  );
}

/** Tap the check-in day, then the check-out day. Nights already taken in the chosen houses are crossed out. */
function RangePicker({ start, end, taken, set }: { start: string; end: string; taken: (day: string) => boolean; set: (start: string, end: string) => void }) {
  const [month, setMonth] = useState((start || today()).slice(0, 7));
  const pick = (day: string) => (!start || end || day <= start ? set(day, "") : set(start, day));
  const n = start && end ? nights(start, end).length : 0;

  return (
    <div className="grid max-w-md gap-3">
      <p aria-live="polite" className="rounded-xl bg-mud px-4 py-3 font-medium">
        {!start ? "Tap the check-in day" : !end ? `${showDate(start)} → now tap the check-out day` : `${showDate(start)} → ${showDate(end)} · ${n} ${n === 1 ? "night" : "nights"}`}
      </p>
      <div className="flex items-center justify-between">
        <span className="font-semibold">{monthName(month)}</span>
        <MonthSwitch month={month} set={setMonth} />
      </div>
      <div className="grid grid-cols-7 gap-y-1 text-center">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <span key={i} aria-hidden className="eyebrow py-1 text-label">{d}</span>)}
        {weeksOf(month).flat().map((day) => {
          const edge = day === start || day === end;
          const inside = start && end && day > start && day < end;
          const full = taken(day);
          return (
            <button
              key={day}
              type="button"
              onClick={() => pick(day)}
              aria-pressed={edge || !!inside}
              aria-label={`${showDate(day)}${full ? ", already booked" : ""}`}
              className={`mx-auto grid size-11 place-items-center text-[15px]
                ${day.slice(0, 7) !== month ? "invisible" : ""}
                ${edge ? "rounded-full bg-forest-deep font-semibold text-mud" : inside ? "bg-sage/25" : "rounded-full hover:bg-mud"}
                ${full && !edge ? "text-ink-soft/50 line-through" : ""} ${day === today() && !edge ? "font-semibold text-laterite" : ""}`}
            >
              {Number(day.slice(8))}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Adds a booking or a block of dates, or changes one: houses, dates, guest, money, extras, then payments and messages. */
export default function BookingForm({ data, photos, id, checkIn, request, send, open, done }: { data: Data; photos: Record<string, string>; id?: string; checkIn?: string; request?: Ask; send?: boolean; open: (id: string, send?: boolean) => void; done: () => void }) {
  const old = id ? data.bookings.find((b) => b.id === id) : undefined;
  const pay = id ? data.payments[id] : undefined;
  const [f, setF] = useState({
    status: (old?.status === "blocked" ? "blocked" : "confirmed") as Stay["status"],
    guest: old?.guest ?? request?.name ?? "",
    guests: old?.guests || request?.guests || 1,
    houses: old?.houses ?? (request ? requestHouses(request.house, houses.map((h) => h.slug)) : []),
    checkIn: old?.checkIn ?? request?.checkIn ?? checkIn ?? "",
    checkOut: old?.checkOut ?? request?.checkOut ?? "",
    notes: old?.notes ?? request?.note ?? "",
    extras: old?.extras ?? ([] as string[]),
    phone: pay?.phone ?? request?.phone ?? "",
    source: pay?.source ?? (request ? "Website" : ""),
    total: pay ? String(pay.total) : "",
    amount: "",
    ref: "",
    on: today(),
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (key: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [key]: e.target.value });
  const toggle = (list: string[], item: string) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

  // Just saved: jump to "Send to the guest" once the booking and its payments have arrived.
  const ready = !!(send && old && pay);
  useEffect(() => {
    if (!ready) return;
    const card = document.getElementById("send-to-guest");
    card?.scrollIntoView({ block: "start" });
    card?.focus({ preventScroll: true });
  }, [ready]);

  // Bookings are never deleted, so a missing one is a new save still arriving from the database.
  if (id && !old) return <p role="status" className="card p-5">Loading the booking…</p>;
  const cancelled = old?.status === "cancelled";
  const blocked = f.status === "blocked";

  const others = data.bookings.filter((b) => b.id !== id && b.status !== "cancelled");
  const takenIn = (house: string, day: string) => others.some((b) => b.houses.includes(house) && covers(b, day));
  const stayNights = f.checkIn && f.checkOut ? nights(f.checkIn, f.checkOut) : [];
  const clash = f.houses.flatMap((h) => stayNights.filter((n) => takenIn(h, n)).map((n) => `${houseName(h)} is taken on ${showDate(n)}`))[0];
  const history = f.phone.replace(/\D/g, "").length >= 10 ? data.bookings.filter((b) => b.id !== id && data.payments[b.id] && samePhone(data.payments[b.id].phone, f.phone)) : [];

  async function run(job: () => Promise<unknown>, after?: () => void) {
    setError("");
    setBusy(true);
    try {
      await job();
      after?.();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    const stay: Stay = {
      status: f.status, guest: blocked ? "" : f.guest, guests: blocked ? 0 : f.guests, houses: f.houses,
      checkIn: f.checkIn, checkOut: f.checkOut, notes: f.notes.trim(), extras: blocked ? [] : f.extras,
    };
    const payment = !id && f.amount ? { amount: Number(f.amount), ref: f.ref.trim(), on: f.on } : undefined;
    run(async () => {
      const saved = await saveBooking(db, stay, blocked ? undefined : { phone: f.phone, total: Number(f.total), source: f.source, payment }, id);
      if (request && !blocked) await markRequest(db, request.id, "booked", saved);
      if (!id && !blocked) open(saved, true); // new guest booking: straight to sending it
      else done();
    });
  }

  function addMoney(e: React.FormEvent) {
    e.preventDefault();
    run(() => addPayment(db, id!, { amount: Number(f.amount), ref: f.ref.trim(), on: f.on }), () => setF({ ...f, amount: "", ref: "" }));
  }

  function cancel() {
    if (confirm(old?.status === "blocked" ? "Unblock these dates?" : "Cancel this booking? Its dates become free again. Payments stay on record.")) run(() => cancelBooking(db, id!), done);
  }

  const paymentFields = (
    <div className="grid gap-4 sm:grid-cols-3">
      <Field label="Amount (₹)"><input type="number" inputMode="numeric" min={1} step={1} value={f.amount} onChange={set("amount")} className="field" /></Field>
      <Field label="UPI reference"><input value={f.ref} onChange={set("ref")} className="field" /></Field>
      <Field label="Paid on"><input type="date" value={f.on} onChange={set("on")} className="field" /></Field>
    </div>
  );
  const wa = (text: string, phone = "") => `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
  const left = pay ? pay.total - received(pay) : 0;

  return (
    <div className="grid gap-6">
      <PageTitle>{!old ? "New booking" : old.status === "blocked" ? "Blocked dates" : old.guest}</PageTitle>
      {cancelled && <p className="card p-4">This booking was cancelled, and its dates are free again. If the guest comes back, add a new booking.</p>}

      <form onSubmit={save} className="grid gap-6">
        <fieldset disabled={cancelled || busy} className="grid gap-6">
          <div role="group" aria-label="Type" className="inline-flex justify-self-start rounded-full bg-sand/50 p-1">
            {([["confirmed", "Guest booking"], ["blocked", "Block dates"]] as const).map(([value, label]) => (
              <button key={value} type="button" aria-pressed={f.status === value} onClick={() => setF({ ...f, status: value })}
                className={`min-h-11 rounded-full px-5 text-[15px] font-medium ${f.status === value ? "bg-white shadow-sm" : "text-ink-soft"}`}>
                {label}
              </button>
            ))}
          </div>

          <Card title="Houses">
            <div className="grid gap-3 sm:grid-cols-3">
              {houses.map((h) => {
                const on = f.houses.includes(h.slug);
                const busyNight = stayNights.find((n) => takenIn(h.slug, n));
                return (
                  <button key={h.slug} type="button" aria-pressed={on} onClick={() => setF({ ...f, houses: houses.map((x) => x.slug).filter((s) => (s === h.slug ? !on : f.houses.includes(s))) })}
                    className={`flex overflow-hidden rounded-2xl bg-mud/60 text-left ring-2 transition sm:block ${on ? "ring-forest-deep" : "ring-transparent hover:ring-sand"}`}>
                    <span className="relative block w-28 shrink-0 bg-sand sm:aspect-[16/10] sm:w-auto">
                      {photos[h.slug] && <img src={photos[h.slug]} alt="" loading="lazy" className="size-full object-cover" />}
                      <span aria-hidden className={`absolute top-2 right-2 grid size-7 place-items-center rounded-full text-sm ${on ? "bg-forest-deep text-mud" : "bg-white/90"}`}>{on ? "✓" : ""}</span>
                    </span>
                    <span className="grid content-center gap-0.5 p-3">
                      <span className="font-semibold">{h.name}</span>
                      <span className={`text-sm ${busyNight ? "font-medium text-laterite" : "text-ink-soft"}`}>{busyNight ? `Taken on ${showDate(busyNight)}` : `${h.guests} guests`}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </Card>

          <Card title="Dates · check-in 2 PM, check-out 11 AM">
            <RangePicker start={f.checkIn} end={f.checkOut} taken={(day) => f.houses.some((h) => takenIn(h, day))} set={(checkIn, checkOut) => setF({ ...f, checkIn, checkOut })} />
            {clash && <p className="font-medium text-laterite">{clash}. Pick other dates or another house.</p>}
          </Card>

          {!blocked && (
            <Card title="Guest">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Name"><input value={f.guest} onChange={set("guest")} autoComplete="off" className="field" /></Field>
                <Field label="Phone" hint="Only you can see this.">
                  <input type="tel" value={f.phone} onChange={set("phone")} autoComplete="off" className="field" />
                </Field>
              </div>
              {history.length > 0 && (
                <div className="grid gap-2 rounded-xl bg-mud p-4">
                  <p className="font-medium">Returning guest · {history.length === 1 ? "1 earlier booking" : `${history.length} earlier bookings`}</p>
                  <ul className="grid gap-1 text-sm">
                    {history.map((b) => (
                      <li key={b.id}>
                        <button type="button" onClick={() => open(b.id)} className="min-h-11 text-left underline underline-offset-4">
                          {b.guest}: {b.houses.map(houseName).join(" + ")}, {showDate(b.checkIn)} {b.checkIn.slice(0, 4)}{b.status === "cancelled" ? " (cancelled)" : ""}
                        </button>
                      </li>
                    ))}
                  </ul>
                  {!f.guest && (
                    <button type="button" onClick={() => setF({ ...f, guest: history[0].guest, source: f.source || "Returning guest" })} className="chip justify-self-start">Use the name {history[0].guest}</button>
                  )}
                </div>
              )}
              <div className="grid gap-1.5">
                <span id="guests-label" className="text-sm font-medium">Number of guests</span>
                <div role="group" aria-labelledby="guests-label" className="flex items-center gap-3">
                  <button type="button" onClick={() => setF({ ...f, guests: Math.max(1, f.guests - 1) })} aria-label="One fewer guest" className="chip w-11 justify-center p-0 text-xl">−</button>
                  <input type="number" inputMode="numeric" min={1} value={f.guests} onChange={(e) => setF({ ...f, guests: Number(e.target.value) })} aria-labelledby="guests-label" className="field w-20 text-center" />
                  <button type="button" onClick={() => setF({ ...f, guests: f.guests + 1 })} aria-label="One more guest" className="chip w-11 justify-center p-0 text-xl">+</button>
                </div>
              </div>
              <div className="grid gap-2">
                <span className="text-sm font-medium">How did they book?</span>
                <div className="flex flex-wrap gap-2">
                  {SOURCES.map((s) => <button key={s} type="button" aria-pressed={f.source === s} onClick={() => setF({ ...f, source: f.source === s ? "" : s })} className="chip">{s}</button>)}
                </div>
              </div>
            </Card>
          )}

          {!blocked && (
            <Card title="Extras · the caretaker sees these">
              <div className="flex flex-wrap gap-2">
                {EXTRAS.map((x) => <button key={x} type="button" aria-pressed={f.extras.includes(x)} onClick={() => setF({ ...f, extras: toggle(f.extras, x) })} className="chip">{f.extras.includes(x) && <span aria-hidden>✓</span>}{x}</button>)}
              </div>
            </Card>
          )}

          {!blocked && (
            <Card title="Money · only you see this">
              <Field label="Total for the stay (₹)"><input type="number" inputMode="numeric" min={1} step={1} value={f.total} onChange={set("total")} className="field sm:max-w-xs" /></Field>
              {!id && (
                <fieldset className="grid gap-3">
                  <legend className="mb-2 text-sm font-medium">Advance received <span className="font-normal text-ink-soft">(leave empty if not paid yet)</span></legend>
                  {paymentFields}
                </fieldset>
              )}
            </Card>
          )}

          <Card title={blocked ? "Reason" : "Notes for the caretaker"}>
            <textarea rows={3} value={f.notes} onChange={set("notes")} aria-label={blocked ? "Reason" : "Notes for the caretaker"} placeholder={blocked ? "Repairs, own use…" : "Arrival time, special requests… (no amounts)"} className="field" />
          </Card>

          {/* Pinned above the phone tab bar, so Save is always in reach. */}
          <div className="sticky bottom-20 z-10 md:bottom-4">
            <p role="alert" className="mb-2 rounded-xl bg-laterite px-4 py-3 text-mud empty:hidden">{error}</p>
            <div className="card flex items-center justify-between gap-3 p-3 pl-5 shadow-lg">
              <span className="min-w-0 truncate text-sm">
                {stayNights.length ? `${stayNights.length} ${stayNights.length === 1 ? "night" : "nights"}` : "No dates yet"}
                {f.houses.length > 0 && ` · ${f.houses.map(houseName).join(" + ")}`}
                {!blocked && Number(f.total) > 0 && ` · ${rupees(Number(f.total))}`}
              </span>
              <button type="submit" className="btn shrink-0 bg-forest-deep text-mud">{busy ? "Saving…" : id ? "Save changes" : blocked ? "Block dates" : "Save booking"}</button>
            </div>
          </div>
        </fieldset>
      </form>

      {old?.status === "confirmed" && pay && (
        <Card title="Payments">
          <p className="text-lg">
            {rupees(received(pay))} received of {rupees(pay.total)} · <strong className={`font-semibold ${old.paid ? "text-forest" : "text-laterite"}`}>{old.paid ? "Fully paid" : `${rupees(left)} due`}</strong>
          </p>
          {pay.entries.length > 0 && (
            <ul className="grid gap-1 text-ink-soft">
              {pay.entries.map((e, i) => <li key={i}>{showDate(e.on)} · {rupees(e.amount)}{e.ref && ` · UPI ${e.ref}`}</li>)}
            </ul>
          )}
          {!old.paid && (
            <form onSubmit={addMoney}>
              <fieldset disabled={busy} className="grid gap-4">
                <legend className="mb-2 text-sm font-medium">Add a payment</legend>
                {paymentFields}
                <button type="submit" className="btn justify-self-start bg-forest text-mud">Add payment</button>
              </fieldset>
            </form>
          )}
        </Card>
      )}

      {old && !cancelled && (
        <>
        {old.status === "confirmed" && pay && (
          <Card title="Send to the guest" id="send-to-guest">
            {send && <p role="status" className="rounded-xl bg-forest/10 px-4 py-3 font-medium text-forest">Booking saved. Send the confirmation to the guest:</p>}
            <GuestSend b={old} p={pay} photos={photos} />
          </Card>
        )}
        <Card title="Caretaker">
          <a href={wa(shareText(old))} target="_blank" rel="noopener noreferrer" className="btn justify-self-start bg-forest text-mud">Share with caretaker on WhatsApp</a>
          <p className="text-sm text-ink-soft">The caretaker's message has the dates, guests, extras and notes, and says "Payment done" or "Check with owner". It never shows amounts or the phone number.</p>
          <div className="flex flex-wrap items-center gap-2 border-t border-sand/70 pt-4">
            <HouseTags slugs={old.houses} />
            <button type="button" onClick={cancel} disabled={busy} className="btn ml-auto min-h-11 px-4 text-laterite underline-offset-4 hover:underline">
              {old.status === "blocked" ? "Unblock these dates" : "Cancel booking"}
            </button>
          </div>
        </Card>
        </>
      )}
    </div>
  );
}
