# Forest Point Homes website

The homepage for forestpointhomes.in. Every enquiry goes to WhatsApp, so there is no booking system, database or prices.
Built with Next.js and Tailwind as a static site.

## Run it on your computer

```
npm install
npm run dev                   # open http://localhost:3000
npm run build && npm run check   # build the site, then test it in Chrome (loader, houses, lightbox, phone menu)
```

## Change the text

All words and facts live in **`content/site.ts`**: headings, house descriptions, the WhatsApp messages,
contact details and the "Good to know" items. Edit the text between the quotes and save.
Lines with `[TODO: ...]` are waiting for the owner's words.

## Add or change photos

Photos live in `public/images/`, one folder per section. Every file there now is a labelled
**PLACEHOLDER**: replace it with a real photo **of the same name** and nothing else needs to change.

| Folder | What goes in it | Size to export |
|---|---|---|
| `hero/` | A video (`.mp4`/`.webm`, plays muted on a loop) **and** a still photo, which shows while the video loads and for visitors who turn off motion. Without a video, the photo is the hero. | Video: 1280–1920 px wide, under ~5 MB, saved for web ("fast start"). Photo: 2000 px wide, WebP, under 300 KB |
| `kasthuri-vana/`, `solai-vana/`, `bangaru-vana/` | That house's photos | 1600 px wide, WebP, ~150–250 KB |
| `story/` | `01-mud-wall`, `02-orchard`, `03-cliff-view` | 1200 × 1200, WebP |
| `nearby/` | One photo per nearby place, in the same order as the cards | 1200 × 900, WebP |
| `land/map.webp` | The illustrated map of the land | 1600 × 800, WebP |
| `app/opengraph-image.jpg` | The picture shown when the link is shared on WhatsApp or Instagram | 1200 × 630, JPG |

How the house folders work:
- **The number in the file name sets the order.** File 1 is the big photo, file 2 is the first photo in the
  small card, files 3–6 fill the row under it. Any extra files show only in the full-screen viewer.
- **The words in the file name become the description** blind visitors hear:
  `kasthuri-vana/05-bedroom-with-garden-view.webp` → "Kasthuri Vana, bedroom with garden view".
  To write a description by hand instead, add it to `content/captions.ts`.
- Any number of photos works. With only one photo, the small card and row hide themselves.
- Photos are not resized by the server, so **export them at the sizes above**. A 5 MB phone photo would make the page slow.

## Admin portal (being built)

- `/admin` is the sign-in page (`components/admin/Portal.tsx`); `lib/firebase.ts` connects it to Firebase.
- `lib/bookings.ts` holds every change made to the Firebase database; `firestore.rules` decides who may do it.
- Set up once: `npm install firebase && npm install -D @firebase/rules-unit-testing`
- Test: `npm run check:bookings` (needs Java 21+ and Node 22.18+; runs on a local copy, never real bookings).
- This repository is public: never commit guest details, passwords or service-account keys.

## Deploy (Vercel)

1. Put this folder in a GitHub repository (GitHub Desktop: *Add existing repository* → *Publish*).
2. On vercel.com: *Add New → Project*, pick the repository, keep the defaults, click *Deploy*.
3. In the Vercel project: *Settings → Domains* → add `forestpointhomes.in` and follow the DNS steps.

After that, every change pushed to GitHub goes live by itself in about a minute.

## For developers

- `app/page.tsx` puts the sections in order; `components/` holds one file per piece
  (`Sections.tsx` has the static bands). `lib/media.ts` reads the photo folders at build time.
- Every WhatsApp link is built by `components/EnquireButton.tsx`; swap it out to move to a booking page later.
- The loading screen plays once per browser session (not with reduced motion) and never runs past 1.8 s.
- `scripts/make-placeholders.mjs` regenerated the placeholder photos; delete it once real photos are in.
