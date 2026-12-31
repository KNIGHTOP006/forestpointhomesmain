// Date and name helpers with no Firebase in them, so the public site can use them without loading the database code.

/** Nights slept in the house. The check-out date is not one, so a new guest can arrive that afternoon. */
export function nights(checkIn: string, checkOut: string) {
  const out: string[] = [];
  for (let d = new Date(`${checkIn}T00:00:00Z`); d.toISOString().slice(0, 10) < checkOut; d.setUTCDate(d.getUTCDate() + 1)) out.push(d.toISOString().slice(0, 10));
  return out;
}

/** "kasthuri-vana" → "Kasthuri Vana", the same as the names in content/site.ts. */
export const houseName = (slug: string) => slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
/** "2027-01-10" → "Sun, 10 Jan" */
export const showDate = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
