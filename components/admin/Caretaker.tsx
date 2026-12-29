"use client";

import { useState, type ReactNode } from "react";
import { CLEAN_STEPS, covers, isUrgent, reportProblem, showDate, updateCleaning, type Cleaning } from "@/lib/bookings";
import { db } from "@/lib/firebase";
import { HouseTags, houses, today, useData, type Data, type Row } from "./Owner";

type Tab = "stays" | "cleaning" | "problem";
const tabs: [Tab, string][] = [["stays", "Stays"], ["cleaning", "Cleaning"], ["problem", "Problem"]];
const message = (e: unknown) => `Not saved. Check the internet and try again. (${(e as { code?: string }).code ?? "error"})`;

/** For the caretaker: who is coming, what to clean, and a way to tell the owner about a problem. Large buttons, simple words, no money. */
export default function Caretaker({ email, onSignOut }: { email: string; onSignOut: () => void }) {
  const { data, error } = useData(false);
  const [tab, setTab] = useState<Tab>("stays");
  const toClean = data ? dueCleans(data).filter((c) => c.status !== "ready").length : 0;

  return (
    <div className="min-h-dvh pb-24 text-lg">
      <header className="pad-x flex items-center justify-between gap-3 py-4">
        <p>
          <span className="eyebrow block text-label">Forest Point · Caretaker</span>
          <span className="text-sm break-all text-ink-soft">{email}</span>
        </p>
        <button type="button" onClick={onSignOut} className="btn min-h-11 px-4 text-forest">Sign out</button>
      </header>

      <nav aria-label="Caretaker portal" className="fixed inset-x-0 bottom-0 z-20 border-t border-sand bg-mud/95 backdrop-blur">
        <div className="pad-x mx-auto flex max-w-2xl gap-1 py-2">
          {tabs.map(([name, label]) => (
            <button key={name} type="button" aria-current={tab === name ? "page" : undefined} onClick={() => { setTab(name); scrollTo({ top: 0 }); }}
              className={`min-h-14 flex-1 rounded-full font-semibold ${tab === name ? "bg-forest-deep text-mud" : "text-forest-deep"}`}>
              {label}
              {name === "cleaning" && toClean > 0 && <span className="ml-1.5 rounded-full bg-laterite px-2 py-0.5 text-sm text-mud">{toClean}</span>}
            </button>
          ))}
        </div>
      </nav>

      <main id="main" tabIndex={-1} className="pad-x mx-auto grid max-w-2xl gap-8 py-4 outline-none">
        {error ? <p role="alert" className="card p-5">{error}</p>
          : !data ? <p role="status">Loading…</p>
          : tab === "stays" ? <Stays data={data} />
          : tab === "cleaning" ? <Cleans data={data} />
          : <Problem data={data} />}
      </main>
    </div>
  );
}

/** Cleans are shown from the day the guests leave. A finished one stays on the list for that day only. */
function dueCleans(data: Data) {
  const day = today();
  return data.cleaning
    .filter((c) => c.due <= day && (c.status !== "ready" || c.due === day))
    .sort((a, b) => Number(isUrgent(b, data.bookings)) - Number(isUrgent(a, data.bookings)) || a.due.localeCompare(b.due));
}

function Section({ title, empty, children }: { title: string; empty: string; children: ReactNode[] }) {
  return (
    <section className="grid gap-3">
      <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
      {children.length ? <ul className="grid gap-3">{children}</ul> : <p className="card p-5 text-ink-soft">{empty}</p>}
    </section>
  );
}

function StayCard({ b }: { b: Row }) {
  const day = today();
  return (
    <li className="card grid gap-2 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <HouseTags slugs={b.houses} />
        {b.status === "confirmed" && (
          <span className={`rounded-full px-3 py-1 text-base font-semibold ${b.paid ? "bg-forest/10 text-forest" : "bg-laterite/10 text-laterite"}`}>
            {b.paid ? "Payment done" : "Check with owner"}
          </span>
        )}
      </div>
      {b.status === "blocked" ? (
        <p className="text-xl font-semibold">Closed{b.notes ? `: ${b.notes}` : ""}</p>
      ) : (
        <p className="text-xl font-semibold">{b.guest} · {b.guests} guests</p>
      )}
      <p>
        {b.checkIn === day ? "Arrive today" : `Arrive ${showDate(b.checkIn)}`}, 2 PM
        <br />
        {b.checkOut === day ? "Leave today" : `Leave ${showDate(b.checkOut)}`}, 11 AM
      </p>
      {!!b.extras?.length && <p className="font-medium">Extras: {b.extras.join(", ")}</p>}
      {b.status === "confirmed" && b.notes && <p className="rounded-xl bg-mud px-4 py-3">{b.notes}</p>}
    </li>
  );
}

function Stays({ data }: { data: Data }) {
  const day = today();
  const live = data.bookings.filter((b) => b.status !== "cancelled" && b.checkOut >= day).sort((a, b) => a.checkIn.localeCompare(b.checkIn));
  const now = live.filter((b) => b.checkIn <= day);
  const next = live.filter((b) => b.checkIn > day);
  const card = (b: Row) => <StayCard key={b.id} b={b} />;
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Today, {showDate(day)}</h1>
      <Section title="Here now, or leaving today" empty="No guests today.">{now.map(card)}</Section>
      <Section title="Coming next" empty="No bookings yet.">{next.slice(0, 20).map(card)}</Section>
    </>
  );
}

function Cleans({ data }: { data: Data }) {
  const [error, setError] = useState("");
  const list = dueCleans(data);
  const save = (c: Cleaning & { id: string }, change: Pick<Cleaning, "status" | "done">) => {
    setError("");
    updateCleaning(db, c.id, change).catch((e) => setError(message(e)));
  };

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Cleaning</h1>
      <p role="alert" className="rounded-xl bg-laterite px-4 py-3 text-mud empty:hidden">{error}</p>
      <Section title="To clean" empty="Nothing to clean now.">
        {list.map((c) => {
          const urgent = isUrgent(c, data.bookings);
          const all = CLEAN_STEPS.every((s) => c.done.includes(s));
          return (
            <li key={c.id} className={`card grid gap-4 p-5 ${urgent && c.status !== "ready" ? "ring-2 ring-laterite" : ""}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <HouseTags slugs={[c.house]} />
                {c.status === "ready" ? <span className="font-semibold text-forest">Ready ✓</span>
                  : urgent ? <span className="rounded-full bg-laterite px-3 py-1 text-base font-semibold text-mud">Urgent: guests at 2 PM</span>
                  : null}
              </div>
              <p>Guests left {c.due === today() ? "today" : `on ${showDate(c.due)}`}.</p>
              {c.status === "pending" && (
                <button type="button" onClick={() => save(c, { status: "cleaning", done: c.done })} className="btn min-h-14 bg-forest-deep text-lg text-mud">Start cleaning</button>
              )}
              {c.status === "cleaning" && (
                <>
                  <ul className="grid gap-2">
                    {CLEAN_STEPS.map((s) => {
                      const on = c.done.includes(s);
                      return (
                        <li key={s}>
                          <button type="button" aria-pressed={on} onClick={() => save(c, { status: "cleaning", done: on ? c.done.filter((x) => x !== s) : [...c.done, s] })}
                            className={`flex min-h-14 w-full items-center gap-3 rounded-xl border px-4 text-left font-medium ${on ? "border-forest bg-forest/10" : "border-sand"}`}>
                            <span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-md border-2 ${on ? "border-forest bg-forest text-mud" : "border-label"}`}>{on ? "✓" : ""}</span>
                            {s}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  <button type="button" disabled={!all} onClick={() => save(c, { status: "ready", done: c.done })} className="btn min-h-14 bg-forest text-lg text-mud disabled:opacity-40">
                    {all ? "House is ready" : `Tick all ${CLEAN_STEPS.length} to finish`}
                  </button>
                </>
              )}
            </li>
          );
        })}
      </Section>
    </>
  );
}

function Problem({ data }: { data: Data }) {
  const [house, setHouse] = useState("");
  const [note, setNote] = useState("");
  const [state, setState] = useState<"" | "sending" | "sent">("");
  const [error, setError] = useState("");
  const day = today();
  // The house the caretaker is most likely at: one with guests now.
  const busy = houses.find((h) => data.bookings.some((b) => b.status === "confirmed" && b.houses.includes(h.slug) && covers(b, day)));

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!house || !note.trim()) return setError(!house ? "Choose the house." : "Write what is wrong.");
    setError("");
    setState("sending");
    try {
      await reportProblem(db, house, note.slice(0, 500));
      setNote("");
      setState("sent");
    } catch (err) {
      setError(message(err));
      setState("");
    }
  }

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Tell the owner about a problem</h1>
      <form onSubmit={send} className="card grid gap-5 p-5">
        <fieldset className="grid gap-2">
          <legend className="mb-2 font-semibold">Which house?</legend>
          {houses.map((h) => (
            <button key={h.slug} type="button" aria-pressed={house === h.slug} onClick={() => { setHouse(h.slug); setState(""); }}
              className={`min-h-14 rounded-xl border px-4 text-left font-medium ${house === h.slug ? "border-forest-deep bg-forest-deep text-mud" : "border-sand"}`}>
              {h.name}{busy?.slug === h.slug ? " · guests now" : ""}
            </button>
          ))}
        </fieldset>
        <label className="grid gap-2">
          <span className="font-semibold">What is wrong?</span>
          <textarea rows={4} maxLength={500} value={note} onChange={(e) => { setNote(e.target.value); setState(""); }} placeholder="Example: Geyser not working in the upstairs bathroom" className="field text-lg" />
        </label>
        <p role="alert" className="text-laterite empty:hidden">{error}</p>
        <button type="submit" disabled={state === "sending"} className="btn min-h-14 bg-laterite text-lg text-mud">{state === "sending" ? "Sending…" : "Send to owner"}</button>
        <p role="status" className="font-semibold text-forest empty:hidden">{state === "sent" ? "Sent. The owner will see it." : ""}</p>
      </form>
      <Section title="Waiting for the owner" empty="No open problems.">
        {data.problems.map((p) => (
          <li key={p.id} className="card grid gap-2 p-5">
            <HouseTags slugs={[p.house]} />
            <p>{p.note}</p>
          </li>
        ))}
      </Section>
    </>
  );
}
