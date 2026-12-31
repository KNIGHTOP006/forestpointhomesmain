"use client";

import { useEffect, useRef, useState } from "react";
import { site } from "@/content/site";
import { requestMistake, requestText, type Request } from "@/lib/requests";

const blank: Request = { name: "", phone: "", house: "", checkIn: "", checkOut: "", guests: 0, note: "" };
const today = () => new Date().toLocaleDateString("en-CA");

/**
 * Mounted once per page. Catches taps on any EnquireButton (a[data-enquire]) and asks for dates first.
 * Send saves the request for the owner's portal, then opens WhatsApp with the details written out.
 * WhatsApp opens even if saving fails, so an enquiry is never lost. Without JavaScript the buttons stay plain WhatsApp links.
 */
export default function EnquiryForm() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [r, setR] = useState(blank);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [trap, setTrap] = useState(""); // hidden field: only bots fill it

  useEffect(() => {
    function onClick(e: MouseEvent) {
      const a = (e.target as Element).closest?.("a[data-enquire]");
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      setR((old) => ({ ...old, house: a.getAttribute("data-enquire") ?? "" }));
      setError("");
      dialog.current?.showModal();
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  const set = (key: keyof Request) => (e: { target: { value: string } }) => setR({ ...r, [key]: key === "guests" ? Number(e.target.value) : e.target.value });
  const chat = (text: string) => `https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(text)}`;

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const mistake = requestMistake(r, today());
    if (mistake) return setError(mistake);
    setError("");
    setSending(true);
    if (!trap) {
      // Firebase loads only now, so the homepage stays light. Give up after 3 s: WhatsApp matters more, and a browser only lets a tap open it for a few seconds.
      const save = Promise.all([import("@/lib/firebase"), import("@/lib/bookings")]).then(([{ db }, { submitRequest }]) => submitRequest(db, r));
      await Promise.race([save, new Promise((ok) => setTimeout(ok, 3000))]).catch(() => {});
    }
    const url = chat(requestText(r, site.name));
    const tab = window.open(url, "_blank");
    if (tab) tab.opener = null;
    else location.href = url; // pop-up blocked: open WhatsApp here instead
    setSending(false);
    dialog.current?.close();
    setR(blank);
  }

  const field = "min-h-12 w-full min-w-0 rounded-xl border border-forest-deep/25 bg-white px-3.5 text-base text-forest-deep focus:border-forest focus:outline-2 focus:outline-forest";

  return (
    <dialog
      ref={dialog}
      aria-labelledby="enquiry-title"
      onClick={(e) => e.target === dialog.current && dialog.current.close()}
      className="m-auto max-h-[92dvh] w-[min(100%-24px,560px)] rounded-2xl bg-mud p-0 text-forest-deep shadow-2xl backdrop:bg-forest-deep/60 backdrop:backdrop-blur-sm"
    >
      <form onSubmit={send} className="grid gap-4 p-6 md:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow text-label">{site.name}</p>
            <h2 id="enquiry-title" className="mt-1 text-[28px] leading-tight font-semibold">Check your dates</h2>
          </div>
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Close" className="grid size-11 shrink-0 place-items-center rounded-full text-2xl hover:bg-sand/50">×</button>
        </div>
        <p className="text-ink-soft">Tell us when you'd like to come. We'll reply on WhatsApp with availability and a quote.</p>

        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1.5">
            <span className="text-sm font-medium">Check-in</span>
            <input type="date" required min={today()} value={r.checkIn} onChange={set("checkIn")} className={field} />
          </label>
          <label className="grid gap-1.5">
            <span className="text-sm font-medium">Check-out</span>
            <input type="date" required min={r.checkIn || today()} value={r.checkOut} onChange={set("checkOut")} className={field} />
          </label>
        </div>
        <div className="grid grid-cols-[1fr_7rem] gap-3">
          <div className="grid gap-1.5">
            <label htmlFor="enquiry-house" className="text-sm font-medium">House</label>
            <select id="enquiry-house" value={r.house} onChange={set("house")} className={field}>
              <option value="">Any house</option>
              {site.houses.list.map((h) => <option key={h.slug} value={h.slug}>{h.name} ({h.guests} guests)</option>)}
              <option value="all">Whole property (all three)</option>
            </select>
          </div>
          <label className="grid gap-1.5">
            <span className="text-sm font-medium">Guests</span>
            <input type="number" inputMode="numeric" required min={1} max={60} value={r.guests || ""} onChange={set("guests")} className={field} />
          </label>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1.5">
            <span className="text-sm font-medium">Your name</span>
            <input required autoComplete="name" maxLength={80} value={r.name} onChange={set("name")} className={field} />
          </label>
          <label className="grid gap-1.5">
            <span className="text-sm font-medium">WhatsApp number</span>
            <input type="tel" required autoComplete="tel" value={r.phone} onChange={set("phone")} className={field} />
          </label>
        </div>
        <label className="grid gap-1.5">
          <span className="text-sm font-medium">Anything else? <span className="font-normal text-ink-soft">(optional)</span></span>
          <textarea rows={2} maxLength={500} value={r.note} onChange={set("note")} placeholder="The occasion, pets, a day visit…" className={`${field} py-3`} />
        </label>
        <label aria-hidden className="absolute -left-[9999px]">
          Leave empty <input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
        </label>

        <p role="alert" className="font-medium text-laterite empty:hidden">{error}</p>
        <button type="submit" disabled={sending} className="btn bg-forest text-white hover:bg-forest-deep disabled:opacity-60">
          {sending ? "Opening WhatsApp…" : "Send on WhatsApp"}
        </button>
        <a href={chat(site.messages.dates)} className="justify-self-center py-2 text-sm text-forest underline underline-offset-4">Or just chat with us on WhatsApp</a>
      </form>
    </dialog>
  );
}
