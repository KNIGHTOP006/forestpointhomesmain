// Tests lib/bookings.ts and firestore.rules with sample bookings, on a local copy of Firestore (never the real one).
// Run: npm run check:bookings   (needs Java 21+ and Node 22.18+)
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { addDoc, collection, deleteDoc, doc, getDoc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import assert from "node:assert/strict";
import fs from "node:fs";
import { replyText, requestHouses, requestMistake, requestText } from "../lib/requests.ts";
import { bookingRef, caption, cardText, jpegToPdf } from "../lib/card.ts";
import { addPayment, cancelBooking, covers, findMistake, isUrgent, guestMessage, houseName, monthSummary, samePhone, waNumber, markFixed, nights, reportProblem, saveBooking, shareText, submitRequest, toCsv, updateCleaning } from "../lib/bookings.ts";

const env = await initializeTestEnvironment({ projectId: "demo-forest-point", firestore: { rules: fs.readFileSync("firestore.rules", "utf8") } });
await env.clearFirestore();
await env.withSecurityRulesDisabled(async (c) => {
  await setDoc(doc(c.firestore(), "users/me@example.com"), { role: "owner" });
  await setDoc(doc(c.firestore(), "users/ct@example.com"), { role: "caretaker" });
});
const google = (email) => ({ email, email_verified: true });
const owner = env.authenticatedContext("u1", google("me@example.com")).firestore();
const caretaker = env.authenticatedContext("u2", google("ct@example.com")).firestore();
const stranger = env.authenticatedContext("u3", google("someone@example.com")).firestore();
const impostor = env.authenticatedContext("u4", { email: "me@example.com", email_verified: false }).firestore();
const nobody = env.unauthenticatedContext().firestore();

const read = async (path) => (await getDoc(doc(owner, path))).data();
const stay = (over) => ({ status: "confirmed", guest: "Ravi", guests: 9, houses: ["solai-vana"], checkIn: "2027-01-10", checkOut: "2027-01-12", notes: "", extras: [], ...over });
const money = { phone: "+91 98765 43210", total: 20000, payment: { amount: 5000, ref: "UPI1", on: "2026-12-24" } };

// Dates and form mistakes
assert.deepEqual(nights("2027-02-27", "2027-03-02"), ["2027-02-27", "2027-02-28", "2027-03-01"]);
assert.equal(findMistake(stay(), money), null);
for (const bad of [{ houses: [] }, { checkIn: "2027-02-30" }, { checkOut: "2027-01-10" }, { checkOut: "2028-01-10" }, { guest: " " }, { guests: 0 }]) assert.ok(findMistake(stay(bad), money), JSON.stringify(bad));
assert.ok(findMistake(stay(), { ...money, phone: "123" }));
assert.ok(findMistake(stay(), { ...money, total: 99.5 }));

// A booking saves everything, and the phone number and amounts stay out of what the caretaker reads
const ravi = await saveBooking(owner, { ...stay(), phone: "leak" }, money);
assert.deepEqual(await read(`bookings/${ravi}`), { ...stay(), paid: false });
assert.equal((await read(`payments/${ravi}`)).phone, "+919876543210");
assert.equal((await read("nights/solai-vana_2027-01-11")).bookingId, ravi);
assert.equal(await read("nights/solai-vana_2027-01-12"), undefined);
assert.equal((await read(`cleaning/${ravi}_solai-vana`)).due, "2027-01-12");

// Double booking: refused, and nothing is half-saved
await assert.rejects(saveBooking(owner, stay({ houses: ["bangaru-vana", "solai-vana"], checkIn: "2027-01-11", checkOut: "2027-01-13" }), money, "clash"), /Solai Vana is already taken on 2027-01-11/);
assert.equal(await read("bookings/clash"), undefined);
assert.equal(await read("nights/bangaru-vana_2027-01-11"), undefined);
await assertFails(setDoc(doc(owner, "nights/solai-vana_2027-01-11"), { bookingId: "clash" }));

// Two saves at the same moment: exactly one wins
const race = await Promise.allSettled(["a", "b"].map((id) => saveBooking(owner, stay({ checkIn: "2027-03-01", checkOut: "2027-03-02" }), money, id)));
assert.equal(race.filter((r) => r.status === "fulfilled").length, 1);

// Arriving on the day another guest leaves is fine
await saveBooking(owner, stay({ guest: "Asha", checkIn: "2027-01-12", checkOut: "2027-01-13" }), money, "asha");

// Moving a booking frees the old nights, keeps earlier payments and moves the cleaning
await saveBooking(owner, stay({ houses: ["kasthuri-vana"], checkIn: "2027-01-11", checkOut: "2027-01-14" }), { phone: money.phone, total: 20000 }, ravi);
assert.equal(await read("nights/solai-vana_2027-01-10"), undefined);
assert.equal((await read("nights/kasthuri-vana_2027-01-13")).bookingId, ravi);
assert.equal(await read(`cleaning/${ravi}_solai-vana`), undefined);
assert.equal((await read(`cleaning/${ravi}_kasthuri-vana`)).due, "2027-01-14");
assert.equal((await read(`payments/${ravi}`)).entries.length, 1);

// Payments
await assert.rejects(addPayment(owner, ravi, { amount: 15001, ref: "", on: "2027-01-10" }), /more than the total/);
await addPayment(owner, ravi, { amount: 15000, ref: "UPI2", on: "2027-01-10" });
assert.equal((await read(`bookings/${ravi}`)).paid, true);

// Owner screens: names, nights, the caretaker's WhatsApp message (no amounts or phone) and the backup file
assert.equal(houseName("kasthuri-vana"), "Kasthuri Vana");
assert.ok(covers(stay(), "2027-01-11") && !covers(stay(), "2027-01-12"));
const share = shareText({ ...stay({ notes: "Gate code 12", extras: ["Campfire", "BBQ"] }), paid: true });
assert.match(share, /^Solai Vana: Ravi, 9 guests\nArrive .*10 Jan, 2 PM\nLeave .*12 Jan, 11 AM\nPayment done\nExtras: Campfire, BBQ\nNotes: Gate code 12$/);
assert.ok(!/₹|9876/.test(share));
assert.ok(samePhone("+91 98765 43210", "9876543210") && !samePhone("9876543210", "9876543211"));
assert.equal(waNumber("98765 43210"), "919876543210");
assert.equal(waNumber("+44 7700 900123"), "447700900123");
const place = { name: "Forest Point Homes", maps: "https://maps.example" };
const owed = { phone: "+919876543210", total: 20000, entries: [{ amount: 5000, ref: "", on: "2027-01-01" }] };
assert.match(guestMessage("confirm", { ...stay(), paid: false }, owed, place), /confirmed[\s\S]*Received: ₹5,000[\s\S]*Balance: ₹15,000/);
assert.match(guestMessage("reminder", { ...stay(), paid: false }, owed, place), /balance of ₹15,000/);
const sum = monthSummary(
  [{ id: "x", ...stay({ checkIn: "2027-01-30", checkOut: "2027-02-02", houses: ["solai-vana", "bangaru-vana"] }), paid: false }, { id: "y", ...stay({ status: "blocked" }), paid: false }],
  { x: owed },
  "2027-01",
);
assert.deepEqual(sum, { days: 31, stays: 1, received: 5000, due: 15000, nights: { "solai-vana": 2, "bangaru-vana": 2 } });
assert.match(shareText({ ...stay(), paid: false }), /Check with owner/);
const csv = toCsv([{ id: ravi, ...(await read(`bookings/${ravi}`)), guest: '=HYPERLINK("x")' }], { [ravi]: await read(`payments/${ravi}`) }).split("\r\n");
assert.equal(csv.length, 2);
assert.ok(csv[1].includes(`"'=HYPERLINK(""x"")"`), csv[1]);
assert.ok(csv[1].includes(`"'+919876543210","","20000","20000"`), csv[1]);

// Documents for the guest: the right facts on each, and a PDF whose index points at its parts
const guest = { id: "abcdef123", ...stay({ extras: ["Campfire"] }), paid: false };
const where = { name: "Forest Point Homes", location: "Begihalli", maps: "https://maps.example", phone: "+91 96113 00422", domain: "forestpointhomes.in" };
const card = (kind, p = owed) => cardText(kind, guest, p, where);
assert.equal(card("confirm").ref, "FP-ABCDEF");
assert.deepEqual(card("confirm").rows.find((r) => r[0] === "Balance"), ["Balance", "₹15,000, by UPI before check-in"]);
assert.ok(card("confirm").rows.some((r) => r[1] === "Campfire"));
assert.deepEqual(card("confirm").rows.find((r) => r[0] === "Extras fee"), ["Extras fee", "₹500, paid to the caretaker on site"]);
assert.ok(!card("receipt").rows.some((r) => r[0] === "Extras fee"));
assert.match(caption("checkin", { ...guest, extras: ["Campfire", "BBQ"] }, owed, where), /Extras: Campfire, BBQ: ₹500 each \(₹1,000\), paid to the caretaker/);
assert.match(guestMessage("confirm", { ...guest, extras: ["Trek"] }, owed, where), /Extras: Trek: ₹500, paid to the caretaker on site/);
assert.ok(!/₹/.test(shareText({ ...guest, extras: ["Campfire"] })), "caretaker message stays without amounts");
assert.match(card("receipt").lead, /₹5,000 received on .*1 Jan 2027/);
assert.ok(card("checkin").notes.some((n) => n.head === "Food"));
assert.equal(card("paid", { ...owed, entries: [{ amount: 20000, ref: "", on: "2027-01-02" }] }).rows.at(-1)[1], "₹20,000");
assert.match(caption("checkin", guest, owed, where), /maps\.example/);
const jpeg = new Uint8Array([0xff, 0xd8, 1, 2, 3, 0xff, 0xd9]);
const pdf = Buffer.from(jpegToPdf(jpeg, 1080, 1600));
const text = pdf.toString("latin1");
assert.ok(text.startsWith("%PDF-1.4") && text.endsWith("%%EOF\n"));
const xrefAt = Number(text.match(/startxref\n(\d+)/)[1]);
assert.ok(text.slice(xrefAt).startsWith("xref"));
const offsets = text.slice(xrefAt).match(/^\d{10} 00000 n $/gm).map((l) => Number(l.slice(0, 10)));
offsets.forEach((o, i) => assert.ok(text.slice(o).startsWith(`${i + 1} 0 obj`), `object ${i + 1}`));
assert.ok(pdf.includes(Buffer.from(jpeg)));

// A clean is urgent only when new guests arrive in that house the same day
const next = [{ ...stay({ checkIn: "2027-01-12", checkOut: "2027-01-13" }), paid: false }];
assert.ok(isUrgent({ house: "solai-vana", due: "2027-01-12" }, next));
assert.ok(!isUrgent({ house: "kasthuri-vana", due: "2027-01-12" }, next));
assert.ok(!isUrgent({ house: "solai-vana", due: "2027-01-12" }, [{ ...next[0], status: "cancelled" }]));

await assertSucceeds(getDoc(doc(caretaker, "users/ct@example.com")));

// Caretaker: can see stays, clean and report. Cannot see money or change bookings
const job = `cleaning/${ravi}_kasthuri-vana`;
await assertSucceeds(getDoc(doc(caretaker, `bookings/${ravi}`)));
await assertFails(getDoc(doc(caretaker, `payments/${ravi}`)));
await assertFails(getDoc(doc(caretaker, "nights/kasthuri-vana_2027-01-13")));
await assertFails(updateDoc(doc(caretaker, `bookings/${ravi}`), { paid: false }));
await assertFails(saveBooking(caretaker, stay({ checkIn: "2027-05-01", checkOut: "2027-05-02" }), money));
await assertFails(updateDoc(doc(caretaker, "users/ct@example.com"), { role: "owner" }));
await assertSucceeds(updateCleaning(caretaker, job.split("/")[1], { status: "ready", done: ["bedrooms"] }));
await assertFails(updateDoc(doc(caretaker, job), { due: "2027-02-01" }));
await assertFails(updateDoc(doc(caretaker, job), { status: "nonsense" }));
await assertFails(deleteDoc(doc(caretaker, job)));
const problem = await assertSucceeds(reportProblem(caretaker, "solai-vana", "Geyser not working"));
await assertFails(reportProblem(caretaker, "solai-vana", "x".repeat(501)));
await assertFails(markFixed(caretaker, problem.id));
await assertSucceeds(markFixed(owner, problem.id));

// A finished clean survives an edit that does not move the check-out date
await saveBooking(owner, stay({ houses: ["kasthuri-vana"], checkIn: "2027-01-11", checkOut: "2027-01-14", notes: "Campfire" }), { phone: money.phone, total: 20000 }, ravi);
assert.equal((await read(job)).status, "ready");

// Requests from the website: anyone can send a well-formed one; only the owner reads and updates them
const ask = { name: " Priya ", phone: "+91 98450 12345", house: "solai-vana", checkIn: "2027-02-13", checkOut: "2027-02-15", guests: 8, note: "Birthday" };
assert.equal(requestMistake(ask, "2027-01-01"), null);
for (const bad of [{ name: "" }, { phone: "12" }, { checkIn: "2026-12-01" }, { checkOut: "2027-02-13" }, { guests: 0 }]) assert.ok(requestMistake({ ...ask, ...bad }, "2027-01-01"), JSON.stringify(bad));
assert.match(requestText(ask, "Forest Point Homes"), /^Hi, I'd like to book at Forest Point Homes\.\nName: Priya\nDates: .*13 Feb 2027 to .*15 Feb 2027 \(2 nights\)\nHouse: Solai Vana\nGuests: 8\nNote: Birthday$/);
assert.match(requestText({ ...ask, house: "all", note: "" }, "X"), /House: Whole property \(all three\)\nGuests: 8$/);
assert.match(replyText(ask, "X"), /^Hi Priya,/);
assert.deepEqual(requestHouses("all", ["a", "b"]), ["a", "b"]);
assert.deepEqual(requestHouses("", ["a", "b"]), []);
const sent = await assertSucceeds(submitRequest(nobody, ask));
assert.equal((await read(`requests/${sent.id}`)).name, "Priya");
const raw = (over) => addDoc(collection(nobody, "requests"), { ...ask, status: "new", at: serverTimestamp(), ...over });
for (const bad of [{ status: "booked" }, { guests: 0 }, { guests: "8" }, { checkIn: "13/02/2027" }, { checkOut: "2027-02-12" }, { house: "villa" }, { note: "x".repeat(501) }, { phone: "call me" }, { extra: 1 }, { at: new Date() }])
  await assertFails(raw(bad));
for (const db of [nobody, stranger, caretaker]) await assertFails(getDoc(doc(db, `requests/${sent.id}`)));
await assertFails(updateDoc(doc(caretaker, `requests/${sent.id}`), { status: "dismissed" }));
await assertFails(updateDoc(doc(owner, `requests/${sent.id}`), { name: "Changed" }));
await assertSucceeds(updateDoc(doc(owner, `requests/${sent.id}`), { status: "booked", bookingId: "x" }));

// Strangers see nothing
for (const db of [stranger, impostor, nobody]) for (const p of [`bookings/${ravi}`, `payments/${ravi}`, job, "users/me@example.com"]) await assertFails(getDoc(doc(db, p)));
await assertFails(setDoc(doc(stranger, "users/someone@example.com"), { role: "owner" }));

// Cancelling frees the nights but keeps the record. Blocking dates needs no guest, payment or cleaning
await cancelBooking(owner, ravi);
assert.equal((await read(`bookings/${ravi}`)).status, "cancelled");
assert.equal((await read(`payments/${ravi}`)).entries.length, 2);
assert.equal(await read(job), undefined);
await assert.rejects(saveBooking(owner, stay(), money, ravi), /was cancelled/);
await saveBooking(owner, stay({ status: "blocked", guest: "", guests: 0, houses: ["kasthuri-vana"], checkIn: "2027-01-11", checkOut: "2027-01-14", notes: "Repairs" }), undefined, "repairs");
assert.equal(await read("payments/repairs"), undefined);
assert.equal(await read("cleaning/repairs_kasthuri-vana"), undefined);

await env.cleanup();
console.log("Bookings and security rules: all checks passed.");
