// Every change the admin portal makes to the database. Who is allowed to do what is in firestore.rules.
import { addDoc, collection, doc, runTransaction, serverTimestamp, updateDoc, type Firestore, type Transaction } from "firebase/firestore";

/** What the caretaker can read. Dates are "YYYY-MM-DD"; houses are slugs from content/site.ts. */
export type Stay = {
  status: "confirmed" | "blocked"; // blocked = repairs or own use
  guest: string;
  guests: number;
  houses: string[];
  checkIn: string;
  checkOut: string;
  notes: string;
  extras?: string[]; // from EXTRAS; missing on bookings made before extras existed
};
export type Booking = Omit<Stay, "status"> & { status: Stay["status"] | "cancelled"; paid: boolean };
export type Entry = { amount: number; ref: string; on: string }; // one UPI payment, in whole rupees
/** Owner only: kept apart because Firestore rules hide whole documents, not single fields. */
export type Payment = { phone: string; total: number; source?: string; entries: Entry[] };
export type Money = { phone: string; total: number; source?: string; payment?: Entry };

export const EXTRAS = ["Campfire", "BBQ", "Cook / meals", "Trek", "Early check-in", "Late check-out"];
/** Each extra costs this, paid to the caretaker on site. It is not part of the booking total. */
export const EXTRA_FEE = 500;
export const extrasFee = (extras: string[]) =>
  extras.length === 1 ? `${rupees(EXTRA_FEE)}, paid to the caretaker on site` : `${rupees(EXTRA_FEE)} each (${rupees(EXTRA_FEE * extras.length)}), paid to the caretaker on site`;
export const CLEAN_STEPS = ["Bedrooms", "Bathrooms", "Kitchen", "Linen", "Outside area"];
export const SOURCES = ["Call", "WhatsApp", "Instagram", "Friend", "Returning guest", "Other"];
export type Cleaning = { house: string; due: string; bookingId: string; status: "pending" | "cleaning" | "ready"; done: string[] };
export type Problem = { house: string; note: string; fixed: boolean };

const MAX_NIGHTS = 90; // keeps one save well under Firestore's request limits
const isDate = (s: string) => {
  const d = new Date(`${s}T00:00:00Z`);
  return !isNaN(+d) && d.toISOString().slice(0, 10) === s;
};
const isRupees = (n: number) => Number.isInteger(n) && n > 0;

/** Nights slept in the house. The check-out date is not one, so a new guest can arrive that afternoon. */
export function nights(checkIn: string, checkOut: string) {
  const out: string[] = [];
  for (let d = new Date(`${checkIn}T00:00:00Z`); d.toISOString().slice(0, 10) < checkOut; d.setUTCDate(d.getUTCDate() + 1)) out.push(d.toISOString().slice(0, 10));
  return out;
}

export const received = (p: Payment) => p.entries.reduce((sum, e) => sum + e.amount, 0);

/** Urgent: new guests arrive in the same house on the day the last ones leave (out by 11 AM, in at 2 PM). */
export const isUrgent = (c: Pick<Cleaning, "house" | "due">, bookings: Booking[]) =>
  bookings.some((b) => b.status === "confirmed" && b.checkIn === c.due && b.houses.includes(c.house));

/** "kasthuri-vana" → "Kasthuri Vana", the same as the names in content/site.ts. */
export const houseName = (slug: string) => slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
/** Is someone (or a block) in the house on the night of this day? */
export const covers = (s: Stay | Booking, day: string) => s.checkIn <= day && day < s.checkOut;
/** "2027-01-10" → "Sun, 10 Jan" */
export const showDate = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

/** The WhatsApp message for the caretaker: never the phone number or amounts. */
export function shareText(b: Booking) {
  const houses = b.houses.map(houseName).join(" + ");
  if (b.status === "blocked") return [`${houses}: closed`, `${showDate(b.checkIn)} to ${showDate(b.checkOut)}`, b.notes].filter(Boolean).join("\n");
  return [
    `${houses}: ${b.guest}, ${b.guests} guests`,
    `Arrive ${showDate(b.checkIn)}, 2 PM`,
    `Leave ${showDate(b.checkOut)}, 11 AM`,
    b.paid ? "Payment done" : "Check with owner",
    b.extras?.length && `Extras: ${b.extras.join(", ")}`,
    b.notes && `Notes: ${b.notes}`,
  ].filter(Boolean).join("\n");
}

export const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
/** The last 10 digits, so "+91 98765 43210" and "9876543210" are the same guest. */
export const samePhone = (a: string, b: string) => a.replace(/\D/g, "").slice(-10) === b.replace(/\D/g, "").slice(-10);
/** A phone number as wa.me wants it: digits only, with India's 91 added to a bare 10-digit number. */
export const waNumber = (phone: string) => {
  const d = phone.replace(/\D/g, "");
  return d.length === 10 ? `91${d}` : d;
};

/** WhatsApp text for the guest: a confirmation, or a reminder of the balance. */
export function guestMessage(kind: "confirm" | "reminder", b: Booking, p: Payment, place: { name: string; maps: string }) {
  const left = p.total - received(p);
  const balance = left > 0 ? `Balance: ${rupees(left)}, to be paid by UPI before check-in.` : "Fully paid. Thank you!";
  if (kind === "reminder")
    return `Hello ${b.guest}, a reminder from ${place.name}: the balance of ${rupees(left)} for your stay from ${showDate(b.checkIn)} is due before check-in. Please pay by UPI and send us the reference. Thank you!`;
  return [
    `Hello ${b.guest}, your stay at ${place.name} is confirmed.`,
    `${b.houses.map(houseName).join(" + ")}, ${b.guests} guests`,
    `Check-in: ${showDate(b.checkIn)}, 2 PM`,
    `Check-out: ${showDate(b.checkOut)}, 11 AM`,
    b.extras?.length && `Extras: ${b.extras.join(", ")}: ${extrasFee(b.extras)}`,
    `Total: ${rupees(p.total)}. Received: ${rupees(received(p))}.`,
    balance,
    `Location: ${place.maps}`,
  ].filter(Boolean).join("\n");
}

/** One month in numbers: money received in it, balance still due on stays that start in it, and nights booked per house. */
export function monthSummary(bookings: (Booking & { id: string })[], payments: Record<string, Payment>, month: string) {
  const first = new Date(`${month}-01T00:00:00Z`);
  const days = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const guests = bookings.filter((b) => b.status === "confirmed");
  const starting = guests.filter((b) => b.checkIn.startsWith(month));
  const nightsIn: Record<string, number> = {};
  for (const b of guests) for (const n of nights(b.checkIn, b.checkOut)) if (n.startsWith(month)) for (const h of b.houses) nightsIn[h] = (nightsIn[h] ?? 0) + 1;
  return {
    days,
    stays: starting.length,
    received: Object.values(payments).flatMap((p) => p.entries).filter((e) => e.on.startsWith(month)).reduce((sum, e) => sum + e.amount, 0),
    due: starting.reduce((sum, b) => sum + (payments[b.id] ? payments[b.id].total - received(payments[b.id]) : 0), 0),
    nights: nightsIn,
  };
}

/** Every booking with its payments, as a spreadsheet file (the owner's backup). */
export function toCsv(bookings: (Booking & { id: string })[], payments: Record<string, Payment>) {
  // A leading = + - @ would make Excel run the cell as a formula.
  const cell = (v: unknown) => `"${String(v ?? "").replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
  const head = ["Booking", "Status", "Guest", "Guests", "Houses", "Check-in", "Check-out", "Phone", "Source", "Total", "Received", "Payments", "Extras", "Notes"];
  const rows = [...bookings].sort((a, b) => a.checkIn.localeCompare(b.checkIn)).map((b) => {
    const p = payments[b.id];
    const list = p?.entries.map((e) => `${e.on} ${e.amount} ${e.ref}`.trim()).join("; ");
    return [b.id, b.status, b.guest, b.guests, b.houses.map(houseName).join(" + "), b.checkIn, b.checkOut, p?.phone, p?.source, p?.total, p && received(p), list, b.extras?.join(", "), b.notes];
  });
  return [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
}

/** The first thing wrong with a booking form, in words for the owner, or null. */
export function findMistake(stay: Stay, money?: { phone: string; total: number }) {
  if (!stay.houses.length) return "Choose at least one house.";
  if (!isDate(stay.checkIn) || !isDate(stay.checkOut)) return "Enter the check-in and check-out dates.";
  if (stay.checkOut <= stay.checkIn) return "Check-out must be after check-in.";
  if ((Date.parse(stay.checkOut) - Date.parse(stay.checkIn)) / 864e5 > MAX_NIGHTS) return `A booking can be ${MAX_NIGHTS} nights at most.`;
  if (stay.status === "blocked") return null;
  if (!stay.guest.trim()) return "Enter the guest's name.";
  if (!Number.isInteger(stay.guests) || stay.guests < 1) return "Enter the number of guests.";
  if (!money || !/^\+?\d{10,15}$/.test(money.phone.replace(/[\s-]/g, ""))) return "Enter a valid phone number.";
  if (!isRupees(money.total)) return "Enter the total in whole rupees.";
  return null;
}

const nightIds = (s: Stay | Booking) => s.houses.flatMap((h) => nights(s.checkIn, s.checkOut).map((n) => `${h}_${n}`));
const needsCleaning = (s: Stay | Booking | undefined, house: string) => s?.status === "confirmed" && s.houses.includes(house);

function addEntry(p: Payment, e: Entry): Payment {
  if (!isRupees(e.amount)) throw new Error("Enter the amount in whole rupees.");
  return { ...p, entries: [...p.entries, e] };
}
function checkTotal(p: Payment) {
  if (received(p) > p.total) throw new Error(`₹${received(p)} received is more than the total of ₹${p.total}.`);
}

/** Adds a booking, or changes the one with this id. All of it is saved, or none of it. Returns the id. */
export async function saveBooking(db: Firestore, stay: Stay, money?: Money, id = doc(collection(db, "bookings")).id) {
  const mistake = findMistake(stay, money);
  if (mistake) throw new Error(mistake);
  const bookingRef = doc(db, "bookings", id);
  const paymentRef = doc(db, "payments", id);

  await runTransaction(db, async (tx) => {
    const old = (await tx.get(bookingRef)).data() as Booking | undefined;
    if (old?.status === "cancelled") throw new Error("This booking was cancelled. Add a new one instead.");
    const oldPayment = (await tx.get(paymentRef)).data() as Payment | undefined;
    const mine = new Set(old ? nightIds(old) : []);
    const wanted = new Set(nightIds(stay));
    const added = [...wanted].filter((n) => !mine.has(n));
    const taken = (await Promise.all(added.map((n) => tx.get(doc(db, "nights", n))))).find((s) => s.exists());
    if (taken) {
      const [house, night] = taken.id.split("_");
      throw new Error(`${houseName(house)} is already taken on ${night}.`);
    }

    let paid = false;
    if (stay.status === "confirmed" && money) {
      let payment: Payment = { phone: money.phone.replace(/[\s-]/g, ""), total: money.total, source: money.source ?? oldPayment?.source ?? "", entries: oldPayment?.entries ?? [] };
      if (money.payment) payment = addEntry(payment, money.payment);
      checkTotal(payment);
      paid = received(payment) === payment.total;
      tx.set(paymentRef, payment);
    }
    // Fields are listed so that nothing extra from a form (a phone number, say) reaches what the caretaker can read.
    const { status, guest, guests, houses, checkIn, checkOut, notes, extras = [] } = stay;
    tx.set(bookingRef, { status, guest: guest.trim(), guests, houses, checkIn, checkOut, notes, extras, paid } satisfies Booking);
    for (const n of mine) if (!wanted.has(n)) tx.delete(doc(db, "nights", n));
    for (const n of added) tx.set(doc(db, "nights", n), { bookingId: id });
    for (const house of new Set([...(old?.houses ?? []), ...houses])) {
      const ref = doc(db, "cleaning", `${id}_${house}`);
      if (!needsCleaning(stay, house)) {
        if (needsCleaning(old, house)) tx.delete(ref);
      } else if (!needsCleaning(old, house) || old?.checkOut !== checkOut) {
        tx.set(ref, { house, due: checkOut, bookingId: id, status: "pending", done: [] } satisfies Cleaning);
      }
    }
  });
  return id;
}

/** Frees the nights and drops the cleaning. The booking and its payments stay on record. */
export function cancelBooking(db: Firestore, id: string) {
  return runTransaction(db, async (tx) => {
    const booking = await readBooking(db, tx, id);
    if (booking.status === "cancelled") return;
    for (const n of nightIds(booking)) tx.delete(doc(db, "nights", n));
    for (const h of booking.houses) if (needsCleaning(booking, h)) tx.delete(doc(db, "cleaning", `${id}_${h}`));
    tx.update(doc(db, "bookings", id), { status: "cancelled" });
  });
}

export function addPayment(db: Firestore, id: string, entry: Entry) {
  return runTransaction(db, async (tx) => {
    const booking = await readBooking(db, tx, id);
    if (booking.status !== "confirmed") throw new Error("Only a confirmed booking can take a payment.");
    const ref = doc(db, "payments", id);
    const payment = addEntry((await tx.get(ref)).data() as Payment, entry);
    checkTotal(payment);
    tx.set(ref, payment);
    tx.update(doc(db, "bookings", id), { paid: received(payment) === payment.total });
  });
}

async function readBooking(db: Firestore, tx: Transaction, id: string) {
  const snap = await tx.get(doc(db, "bookings", id));
  if (!snap.exists()) throw new Error("Booking not found.");
  return snap.data() as Booking;
}

export const updateCleaning = (db: Firestore, id: string, change: Pick<Cleaning, "status" | "done">) => updateDoc(doc(db, "cleaning", id), change);

export const reportProblem = (db: Firestore, house: string, note: string) => addDoc(collection(db, "problems"), { house, note: note.trim(), fixed: false, at: serverTimestamp() });

export const markFixed = (db: Firestore, id: string) => updateDoc(doc(db, "problems", id), { fixed: true });
