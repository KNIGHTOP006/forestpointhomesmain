# Admin portal handoff

Forest Point Homes (forestpointhomes.in): a private admin portal at `/admin` in this repo, for the owner and one caretaker.
Status as of 29 December 2026. This repo is public: never commit guest details, passwords or service-account keys.

`claude.md` says "no database, auth or booking". The owner has since asked for this portal, so for `/admin` this file wins.
Everything else in `claude.md` (design tokens, plain language, 44px buttons, accessibility) still applies.

## Decisions already made by the owner
- Three houses, rented whole: `kasthuri-vana`, `solai-vana`, `bangaru-vana` (slugs from `content/site.ts`). One shared calendar for all three.
- Bookings come by call and WhatsApp. The owner types them in. No online guest booking.
- One caretaker, Android phone, reads basic English. Only two people have access.
- Track bookings and payments. Guests pay by UPI: an advance first, the balance before check-in.
- Sign-in is with Google. Running cost should be as close to zero as possible (Firebase free plan).
- Hosting stays on Vercel for now. A move to a free host (Cloudflare was suggested) comes later; the site is a static export (`output: "export"`), so there is no server code.

## Assumptions the owner has not confirmed
- The caretaker does not see guest phone numbers. They are in `payments`, which he cannot read.
- Maximum group size: the site says 35 to 40, `claude.md` says 32. No limit is enforced yet.

## What is built
| File | Purpose |
|---|---|
| `lib/firebase.ts` | Connects to Firebase project `forest-point-homes-main` (public web config) |
| `app/admin/page.tsx`, `components/admin/Portal.tsx` | Google sign-in, then an owner, caretaker or no-access screen (titles only) |
| `lib/bookings.ts` | `saveBooking`, `cancelBooking`, `addPayment`, `updateCleaning`, `reportProblem`, `markFixed`, `findMistake`, `nights` |
| `firestore.rules` | Who may read and change what |
| `scripts/check-bookings.mjs` | Tests for the two files above (`npm run check:bookings`) |

## Website requests (owner's decision, 31 December 2026)
`claude.md` says every enquiry goes straight to WhatsApp. The owner asked for a short form first: every "Book Now" button (`EnquireButton`) is still a WhatsApp link, but `components/EnquiryForm.tsx` catches the tap, asks for dates, house, guests, name and phone, saves a `requests` document, then opens WhatsApp with the details written out (even if saving fails). They appear in the portal's Requests tab, with Reply on WhatsApp, Make booking and Dismiss.

## Database (Firestore)
- `users/{Gmail address, small letters}`: `role` = `owner` or `caretaker`. Added by hand in the Firebase console.
- `bookings/{id}`: guest, guests, houses, checkIn, checkOut, notes, status (`confirmed`, `blocked`, `cancelled`), paid. The caretaker can read these.
- `payments/{id}`: same id as the booking. phone, total, entries (amount, UPI ref, date). Owner only.
- `nights/{house}_{date}`: one per booked night, never updated, which is what stops double bookings. The check-out date is not a night.
- `cleaning/{bookingId}_{house}`: due, status (`pending`, `cleaning`, `ready`), done. Created with the booking; show it from its due date.
- `problems/{id}`: house, note, fixed, at.
- `requests/{id}`: name, phone, house ("" = any, "all", or a slug), checkIn, checkOut, guests, note, status (`new`, `replied`, `booked`, `dismissed`), bookingId, at. Anyone can create one in exactly this shape; only the owner reads or updates it.

## Verified (29 December 2026)
- `firebase` and `@firebase/rules-unit-testing` installed; `npm run build` passes with `/admin`.
- `npm run check:bookings` passes on the real rules engine (Firestore emulator, Java 21).
- The owner signed in with Google on `localhost:3000/admin` and saw "Owner portal".
- Not yet tried: caretaker sign-in, and sign-in on the live domain.

## Do first
1. `npm install firebase` and `npm install -D @firebase/rules-unit-testing`
2. `npm run build`, then `npm run check:bookings` (Java 21+, Node 22.18+). Fix anything that fails.
3. Ask the owner to confirm in the Firebase console: Google sign-in is on, `forestpointhomes.in` is an authorized domain, both `users` documents exist, and `firestore.rules` is published.
4. `npm run dev`, open `localhost:3000/admin`, and have the owner sign in. Expect "Owner portal".

## Build next, in this order
1. **Owner (built, waiting for the owner to test):** `components/admin/Owner.tsx` (Today, Bookings), `Calendar.tsx` (month with a bar per stay), `BookingForm.tsx` (one page), `Money.tsx`. Added at the owner's request: extras on a booking (`bookings.extras`, caretaker sees them), booking source (`payments.source`, owner only), guest history by phone, WhatsApp confirmation and balance reminder to the guest, monthly money summary. The guest messages carry no UPI ID yet. Original list: Today (arrivals, departures, house status, balances due, problems), shared month calendar with a colour per house, booking form, bookings list with search and filters, "Share on WhatsApp" for the caretaker (no amounts), blocking dates, "Download bookings" as a backup.
2. **Caretaker (built in `components/admin/Caretaker.tsx`, waiting to be tested):** upcoming stays ("Payment done" or "Check with owner", never amounts), cleaning (Start, checklist of bedrooms, bathrooms, kitchen, linen and outside area, then Ready), report a problem. Large buttons, simple English.
3. **Done** (`isUrgent` in `lib/bookings.ts`, shown to both): mark a clean as urgent when another guest arrives in the same house that day: check-out is 11 AM, check-in is 2 PM.
4. **Later:** automatic Android notifications (needs a small server piece), cleaning photos, income reports, online booking.

Work on the `admin-portal` branch. Do not push to `main` until the owner has tested it.
