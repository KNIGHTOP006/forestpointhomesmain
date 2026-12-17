# Build the Forest Point Homes website

## Role and goal
You are a senior front-end engineer and web designer. Build the production website for
**Forest Point Homes**, three mud-block houses on a forest cliff near Bannerghatta, Bengaluru.
The site must make guests want to stay and send every enquiry to WhatsApp. There is no online
booking, no prices and no payments: rates, the advance and the cancellation terms are all handled
in the enquiry.

## Reference files (in this folder)
- `design/Main.dc.html` is the approved homepage design. Match its sections, order, copy,
  colours, type and layout. It uses a design-tool format: ignore `<x-dc>`, `<helmet>`,
  `data-picture-slot` and the `<script type="text/x-dc">` block, and treat each picture slot as
  "a real photo goes here". Rebuild it as clean Next.js components, not a copy of this markup.
- `public/images/` holds the owner's photos (see "Photos" below).

## Property facts (the only facts you may use)
- Name and tagline: Forest Point Homes, "A home rooted in nature."
- Location: Begihalli, 5 km from Bannerghatta Circle, Bengaluru. Google Maps:
  https://maps.app.goo.gl/DKDjCVvhCnyAh8LN8
- The houses sit on a cliff with forest views, inside a fruit orchard. They are mud-block row houses.
- Each house has 3 AC bedrooms with attached bathrooms, bay windows, balconies, a fully equipped
  kitchen and free Wi-Fi.
  - **Kasthuri Vana** (Grand villa): 10–12 guests. One bedroom has two queen beds and a bay window.
  - **Solai Vana** (Classic villa): 8–10 guests.
  - **Bangaru Vana** (Classic villa): 8–10 guests.
  - All three together: up to 32 guests.
- Ways to stay: one house, the whole property, day visits and events. Site visits are welcome.
- On the land: a 15,000 sq ft lawn (badminton, box cricket, gatherings), a watchtower, a garden
  tour of the 1.5-acre fruit and vegetable farm, and indoor games (carrom, chess, board games).
- On request: campfire and BBQ, and guided short treks into the forest.
- Food: self-cooking in each kitchen, home-cooked meals or a cook on request, or Swiggy and Zomato.
- On site: a caretaker, power backup, hot water, AC and ample parking.
- House rules: check-in 2 PM, check-out 11 AM. Pets welcome, alcohol allowed. No outdoor music
  after sunset (it is a forest), but indoor music is fine.
- Contact: phone and WhatsApp +91 96113 00422 (`https://wa.me/919611300422`),
  forestpointhomes@gmail.com, Instagram @forestpointhomes. Domain: forestpointhomes.in.

Anything not listed here (drive times, history, awards, reviews, prices) must not be invented.
Leave a visible `[TODO: ...]` and list it in your summary.

## Stack
- Next.js (App Router, TypeScript) + Tailwind CSS, as a static export (`output: 'export'`,
  `images: { unoptimized: true }`), hosted from GitHub on Vercel.
- All text and facts live in one typed file, `content/site.ts`. Pages read from it.
- No database, CMS, auth or booking. Ask before adding any dependency; name it and say why.

## Design tokens
| Token | Value | Use |
|---|---|---|
| Deep forest | `#24382A` | headings, dark bands, footer |
| Forest | `#3A5A40` | buttons, nearby band |
| Mud cream | `#F3ECE1` | page background |
| Clay sand | `#D9C3A5` | light cards, dividers |
| Laterite | `#9A5230` | the enquiry band and links only |
| Sage | `#6F8463` | small labels and icons |
- Font: Manrope (Google Fonts, via `next/font`), weights 400, 500 and 600 only.
- Headings 56–80px on desktop, about 36–44px on phones, in sentence case. Small labels are 12px,
  uppercase, with 0.12em letter spacing.
- Corners: 16px on cards, fully round on buttons. Easing: `cubic-bezier(0.22, 1, 0.36, 1)`.

## Photos (drop-in folders, so the owner can add photos later without code changes)
```
public/images/hero/                   the cliff view (first file = hero)
public/images/kasthuri-vana/          01-exterior.webp, 02-bedroom.webp, ...
public/images/solai-vana/
public/images/bangaru-vana/
public/images/land/                   lawn, watchtower, orchard, campfire
public/images/story/                  01-mud-wall, 02-orchard, 03-cliff-view
public/images/nearby/
```
- `lib/media.ts` reads these folders at build time (`fs.readdirSync`, sorted by file name). The
  number in a file name sets the order, and its words become the alt text
  ("Kasthuri Vana, bedroom"). An optional `content/captions.ts` can override alt text.
- File 1 in a house folder is its main photo, file 2 is the inset card's first photo, and files
  3–6 fill the photo row. Every other file is still in that house's gallery.
- Layouts must look finished with any count. A house with only 1 photo hides its inset card and
  photo row. Never show empty boxes or "coming soon" frames.
- Until real photos exist, use one neutral placeholder image per house marked `[TODO: photos]`.

## The homepage, in order (follow `design/Main.dc.html`)
1. **Header:** the FOREST POINT wordmark at the top left. At the top right, a cream pill holds
   links to Houses, The land and Nearby, plus a green "Check dates on WhatsApp" button.
   It collapses to a menu button on phones.
2. **Hero:** a full-screen photo with "A home rooted in nature." and
   "Three mud homes on a forest cliff, 5 km from Bannerghatta Circle, Bengaluru.",
   plus a WhatsApp button and "See the houses".
3. **Intro:** a leaf icon, a small label, a centred heading and one short paragraph.
4. **Houses:**
   - Kasthuri Vana gets a large photo card, with its inset card and 4-photo row below it, its
     feature list, and an "Ask about Kasthuri Vana" button.
   - Solai Vana and Bangaru Vana sit side by side, each with a main photo, an inset card, a
     4-photo row, a short text and an "Ask about ..." button.
   - **Inset card behaviour:** it shows that house's photos with a "2 / N" counter and
     previous/next buttons. Clicking the main photo or any photo in the row opens a full-screen
     lightbox for that house's whole folder, with keyboard arrows, Escape to close, and swipe on
     phones.
5. **The land:** a dark band with a slot for the illustrated map (`[TODO: illustrated map]`) and
   six items: lawn, watchtower, orchard walk, campfire and BBQ, treks, indoor games.
6. **Our story:** three cards that stack as you scroll (spec below).
7. **Nearby:** a green band with cards for Bannerghatta National Park, Bannerghatta Biological
   Park, the Butterfly Park, and one `[TODO]` card. Names only, with no distances unless the
   owner gives them.
8. **Good to know:** six short items covering check-in and check-out, food, pets and alcohol,
   quiet after sunset, comforts, and rates on request.
9. **Enquiry band:** a Laterite band headed "Tell us your dates.", with WhatsApp and
   "Book a site visit" buttons.
10. **Footer:** the Maps link, phone, email, Instagram and © year.

**WhatsApp links** are always `https://wa.me/919611300422?text=<url-encoded message>`, with the
message naming the house or the site visit. Build them all with one `EnquireButton` component,
so a booking page can replace them later.

## Loading screen
- On the first visit in a browser session, the hero photo appears inside a Forest Point mark
  (a mud-house silhouette: a pitched roof over an arched door, as inline SVG). The mark is
  about 28% of the screen's height, on Deep forest, with a small "0%" counter at the bottom right.
- When the hero image has loaded (no sooner than 600 ms), the mark grows over 900 ms until the
  photo fills the screen and becomes the hero. Then the hero text rises word by word,
  60 ms apart.
- The whole sequence lasts 1.8 seconds at most, even if the image is slow. It can be skipped with
  any tap or key. The counter follows the real image load.
- For visitors who have turned on reduced motion, there is no loading screen; the hero fades in.

## Story cards
- Three cards: "Built from the earth" (arch-shaped photo window, Deep forest card),
  "Grown on 1.5 acres" (leaf-shaped window, Clay sand card), and "On the edge of the forest"
  (cliff ridge-line window, Forest card). The body text is `[TODO: owner's words]`.
- On desktop, each card uses `position: sticky; top: 40px` and the next one slides over it.
  As a card enters the screen, its window opens from a smaller, rounder shape once (800 ms).
  The photo inside drifts about 8% slower than the page.
- On phones, the cards run in normal flow, with the photo above the text and no pinning.

## Rules
- Mobile first: most guests arrive from WhatsApp or Instagram on a phone. Buttons are at least
  44px tall.
- Accessibility: real links and buttons, alt text on every photo, decorative shapes hidden from
  screen readers, 4.5:1 text contrast, focus states, and a skip link.
- Respect `prefers-reduced-motion` everywhere. No carousels that auto-play, no parallax on text,
  no fade-in on every section.
- Speed: the hero is about 2,000px wide in WebP or AVIF, under 300 KB, loaded first. Other photos
  load lazily. Aim for Lighthouse mobile ≥ 90 for Performance, Accessibility and SEO.
- SEO: page title and description, Open Graph image, `sitemap.xml`, `robots.txt`, and
  `LodgingBusiness` JSON-LD built only from the facts above.
- Never show prices, an advance amount or cancellation terms. Never write reviews,
  testimonials or ratings. Never commit secrets.

## How to work
Work in phases. After each phase, stop and give a summary of at most 15 lines: what changed, files
touched, how to preview, open TODOs. Then wait for my "go".
- **Phase 0:** plan only. Write the file tree, the `content/site.ts` shape, how `lib/media.ts`
  works, and the list of TODOs. No code.
- **Phase 1:** project setup, tokens, fonts, header, footer, `EnquireButton`, `lib/media.ts`.
- **Phase 2:** hero, intro, the houses with their inset cards, photo rows and lightbox.
- **Phase 3:** the land, story cards, nearby, good to know, the enquiry band.
- **Phase 4:** the loading screen, motion, reduced motion and phone checks.
- **Phase 5:** SEO, accessibility and performance pass, a README (how to add photos, edit text in
  `content/site.ts`, and deploy), then deploy to Vercel.

## Example: the end of Phase 0
> Goal: static Next.js site for Forest Point Homes; every enquiry goes to WhatsApp; no prices.
> Tree: app/page.tsx · components/{Header,Hero,HouseCard,InsetGallery,Lightbox,StoryCards,Loader,EnquireButton}.tsx · content/site.ts · lib/media.ts
> Media: lib/media.ts lists public/images/<folder> at build time → [{src, alt}] sorted by name.
> TODOs: real photos (all folders), illustrated map, story text ×3, one nearby place.
> Risks: few photos per house at launch → inset card and row hide until there are 3+.
> Waiting for "go" to start Phase 1.