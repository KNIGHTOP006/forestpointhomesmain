// What goes on the documents sent to a guest (as an image card and a PDF), and a tiny PDF maker.
// Kept free of browser code so scripts/check-bookings.mjs can test it.
import { extrasFee, guestMessage, houseName, received, rupees, showDate, type Booking, type Payment } from "./bookings.ts";

export type Kind = "confirm" | "receipt" | "checkin" | "paid";
export const KINDS: [Kind, string][] = [["confirm", "Booking confirmation"], ["receipt", "Payment receipt"], ["checkin", "Check-in info"], ["paid", "Fully paid"]];
export type Place = { name: string; location: string; maps: string; phone: string; domain: string };
export type Card = { title: string; lead: string; rows: [string, string][]; notes: { head: string; lines: string[] }[]; ref: string; footer: string };

// Same facts and wording as "Good to know" on the site (content/site.ts).
const RULES = ["Check-in 2 PM, check-out 11 AM", "Pets welcome, alcohol allowed", "Quiet outside after sunset; music indoors is fine"];
const FOOD = "Cook in your kitchen, ask for home-cooked meals, or order on Swiggy and Zomato.";

/** A short reference the guest can quote: "FP-" and the start of the booking id. */
export const bookingRef = (id: string) => `FP-${id.slice(0, 6).toUpperCase()}`;
const day = (d: string) => `${showDate(d)} ${d.slice(0, 4)}`;

export function cardText(kind: Kind, b: Booking & { id: string }, p: Payment, place: Place): Card {
  const paid = received(p);
  const left = p.total - paid;
  const last = p.entries.at(-1);
  const where: [string, string] = ["House", b.houses.map(houseName).join(" + ")];
  const dates: [string, string][] = [["Check-in", `${day(b.checkIn)} · 2 PM`], ["Check-out", `${day(b.checkOut)} · 11 AM`]];
  const stay: [string, string][] = [["Guest", `${b.guest} · ${b.guests} guests`], where, ...dates, ...(b.extras?.length ? ([["Extras", b.extras.join(", ")], ["Extras fee", extrasFee(b.extras)]] as [string, string][]) : [])];
  const money: [string, string][] = [["Total", rupees(p.total)], ["Paid", rupees(paid)], ["Balance", left > 0 ? `${rupees(left)}, by UPI before check-in` : "Nil"]];
  const rules = { head: "Good to know", lines: RULES };
  const base = { ref: bookingRef(b.id), footer: `${place.phone} · ${place.domain}` };

  switch (kind) {
    case "confirm":
      return { ...base, title: "Booking confirmed", lead: `Thank you, ${b.guest}. Your stay at ${place.name} is booked.`, rows: [...stay, ...money], notes: [rules] };
    case "receipt":
      return {
        ...base,
        title: "Payment received",
        lead: last ? `${rupees(last.amount)} received on ${day(last.on)}${last.ref ? ` · UPI ref ${last.ref}` : ""}. Thank you!` : "No payment recorded yet.",
        rows: [where, ...dates, ...money],
        notes: [],
      };
    case "checkin":
      return {
        ...base,
        title: "See you soon",
        lead: `${b.guest}, your stay starts on ${day(b.checkIn)}. Here is what to know before you come.`,
        rows: [...stay, ...(left > 0 ? [["Balance due", `${rupees(left)}, by UPI before check-in`] as [string, string]] : [])],
        notes: [{ head: "Getting here", lines: [place.location, "Tap the Maps link in our message for directions."] }, { head: "Food", lines: [FOOD] }, rules],
      };
    case "paid":
      return { ...base, title: "Fully paid", lead: `Thank you, ${b.guest}. Your stay is fully paid. We look forward to hosting you.`, rows: [where, ...dates, ["Total paid", rupees(paid)]], notes: [] };
  }
}

/** The WhatsApp text that goes with the card. Links live here, because a picture can't be tapped. */
export function caption(kind: Kind, b: Booking, p: Payment, place: Place) {
  const left = p.total - received(p);
  const last = p.entries.at(-1);
  if (kind === "confirm") return guestMessage("confirm", b, p, { name: place.name, maps: place.maps });
  if (kind === "receipt") return `Hello ${b.guest}, we received ${last ? rupees(last.amount) : "your payment"}. Thank you! ${left > 0 ? `Balance: ${rupees(left)}, before check-in.` : "Your stay is fully paid."}`;
  if (kind === "checkin") return `Hello ${b.guest}, see you on ${showDate(b.checkIn)}! Check-in is from 2 PM.${b.extras?.length ? `\nExtras: ${b.extras.join(", ")}: ${extrasFee(b.extras)}` : ""}\nLocation: ${place.maps}\nCall or WhatsApp us on ${place.phone} on the way.`;
  return `Hello ${b.guest}, your stay at ${place.name} is fully paid. Thank you, and see you on ${showDate(b.checkIn)}!`;
}

/** Wraps one JPEG on an A4 page as a PDF file. A PDF can hold a JPEG as it is, so no library is needed. */
export function jpegToPdf(jpeg: Uint8Array, width: number, height: number) {
  const pageW = 595.28, pageH = 841.89, margin = 28; // A4 in points
  const scale = Math.min((pageW - 2 * margin) / width, (pageH - 2 * margin) / height);
  const w = width * scale, h = height * scale;
  const draw = `q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${((pageW - w) / 2).toFixed(2)} ${(pageH - margin - h).toFixed(2)} cm /Im0 Do Q`;

  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let size = 0;
  const add = (x: string | Uint8Array) => {
    const bytes = typeof x === "string" ? new TextEncoder().encode(x) : x;
    parts.push(bytes);
    size += bytes.length;
  };
  const obj = (n: number, ...body: (string | Uint8Array)[]) => {
    offsets[n] = size;
    add(`${n} 0 obj\n`);
    body.forEach(add);
    add("\nendobj\n");
  };

  add("%PDF-1.4\n");
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  obj(4, `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`, jpeg, "\nendstream");
  obj(5, `<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`);
  const xref = size;
  add(`xref\n0 6\n0000000000 65535 f \n${offsets.slice(1).map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);

  const out = new Uint8Array(size);
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}
