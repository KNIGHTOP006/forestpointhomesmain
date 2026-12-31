// Booking requests sent from the public website. Anyone may create one; only the owner can read them (firestore.rules).
// No Firebase here, so the homepage form stays light; saving is submitRequest in lib/bookings.ts.
import { houseName, nights, showDate } from "./dates.ts";

/** house: "" = any house, "all" = the whole property, otherwise a slug from content/site.ts. */
export type Request = { name: string; phone: string; house: string; checkIn: string; checkOut: string; guests: number; note: string };
export type Saved = Request & { status: "new" | "replied" | "booked" | "dismissed"; bookingId?: string };

const day = (d: string) => `${showDate(d)} ${d.slice(0, 4)}`;
export const houseLabel = (house: string) => (house === "" ? "Any house" : house === "all" ? "Whole property (all three)" : houseName(house));
/** The houses a request asks for: none for "any", every one for "all". */
export const requestHouses = (house: string, all: string[]) => (house === "all" ? all : house ? [house] : []);

/** The first thing wrong with the form, in words for the guest, or null. */
export function requestMistake(r: Request, today: string) {
  if (!r.name.trim()) return "Please enter your name.";
  if (!/^\+?[\d\s-]{10,18}$/.test(r.phone.trim())) return "Please enter your WhatsApp number.";
  if (!r.checkIn || !r.checkOut) return "Please choose your dates.";
  if (r.checkIn < today) return "Check-in can't be in the past.";
  if (r.checkOut <= r.checkIn) return "Check-out must be after check-in.";
  if (!Number.isInteger(r.guests) || r.guests < 1 || r.guests > 60) return "Please enter how many guests.";
  return null;
}

/** The WhatsApp message the guest sends to the owner. */
export function requestText(r: Request, place: string) {
  const n = nights(r.checkIn, r.checkOut).length;
  return [
    `Hi, I'd like to book at ${place}.`,
    `Name: ${r.name.trim()}`,
    `Dates: ${day(r.checkIn)} to ${day(r.checkOut)} (${n} ${n === 1 ? "night" : "nights"})`,
    `House: ${houseLabel(r.house)}`,
    `Guests: ${r.guests}`,
    r.note.trim() && `Note: ${r.note.trim()}`,
  ].filter(Boolean).join("\n");
}

/** The owner's first reply to a request. */
export const replyText = (r: Request, place: string) =>
  `Hi ${r.name.trim()}, thank you for your request at ${place} for ${day(r.checkIn)} to ${day(r.checkOut)}, ${r.guests} guests (${houseLabel(r.house)}). `;
