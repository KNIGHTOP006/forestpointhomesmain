// Browser check of the built site. Run: npm run build && npm run check
// Serves out/ itself on a free port and drives the Chrome already installed (env CHROME to override).
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const OUT = path.resolve("out");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".txt": "text/plain", ".xml": "application/xml", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".mp4": "video/mp4", ".webm": "video/webm" };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split("?")[0]);
  const file = [url, url + ".html", path.join(url, "index.html")].map((u) => path.join(OUT, u)).find((f) => f.startsWith(OUT) && fs.existsSync(f) && fs.statSync(f).isFile());
  const served = file ?? path.join(OUT, "404.html");
  const type = TYPES[path.extname(served)] ?? "application/octet-stream";
  const body = fs.readFileSync(served);
  const range = file && /bytes=(\d+)-(\d*)/.exec(req.headers.range ?? ""); // video needs byte ranges, like Vercel serves
  if (range) {
    const start = +range[1], end = range[2] ? +range[2] : body.length - 1;
    res.writeHead(206, { "content-type": type, "content-range": `bytes ${start}-${end}/${body.length}`, "accept-ranges": "bytes" });
    return res.end(body.subarray(start, end + 1));
  }
  res.writeHead(file ? 200 : 404, { "content-type": type, "accept-ranges": "bytes" });
  res.end(body);
});
await new Promise((r) => server.listen(0, r));
const URL = `http://localhost:${server.address().port}/`;

const browser = await chromium.launch({ executablePath: process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe" });
const errors = [];
const open = async (opts = {}, { track = true } = {}) => {
  const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, ...opts })).newPage();
  if (track) {
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => r.status() >= 400 && !r.url().includes("/nope") && errors.push(`${r.status()} ${r.url()}`));
  }
  return p;
};
const hasLoader = (p) => p.evaluate(() => document.documentElement.hasAttribute("data-loader"));
const loaderGone = (p) => p.waitForFunction(() => !document.documentElement.hasAttribute("data-loader"), null, { timeout: 5000 });
const opacities = (p, sel) => p.$$eval(sel, (ws) => ws.map((w) => getComputedStyle(w).opacity));
const check = async (name, fn) => { await fn(); console.log("ok  ", name); };

await check("first visit: loader ends by 1.8s, focus on main, headline revealed; reload skips it", async () => {
  const p = await open();
  await p.goto(URL, { waitUntil: "commit" });
  await p.waitForSelector("html[data-loader]");
  assert.ok((await opacities(p, "h1 .word")).every((o) => +o < 0.05), "headline hidden during loader");
  await loaderGone(p);
  const t = await p.evaluate(() => performance.now());
  assert.ok(t < 2100, `loader ended at ${Math.round(t)}ms`);
  assert.equal(await p.evaluate(() => document.activeElement?.id), "main");
  await p.waitForTimeout(1500);
  assert.ok((await opacities(p, "h1 .word")).every((o) => o === "1"), "headline revealed");
  await p.reload();
  await p.waitForTimeout(100);
  assert.equal(await hasLoader(p), false);
});

await check("loader leaves within ~2s even when the JS bundle never loads", async () => {
  const p = await open({}, { track: false }); // the blocked chunks are expected failures
  await p.route("**/_next/static/chunks/**", (r) => r.abort());
  await p.goto(URL, { waitUntil: "commit" });
  await p.waitForSelector("html[data-loader]");
  await loaderGone(p);
  assert.ok((await p.evaluate(() => performance.now())) < 2600);
  await p.waitForTimeout(1500);
  assert.ok((await opacities(p, "h1 .word")).every((o) => o === "1"), "headline shows without JS");
  assert.ok((await opacities(p, ".story-card h3 .word")).every((o) => o === "1"), "story headings show without JS");
});

await check("any key skips the loader", async () => {
  const p = await open();
  await p.goto(URL, { waitUntil: "domcontentloaded" });
  await p.waitForTimeout(150);
  if (!(await hasLoader(p))) return console.log("      (loader already done before the key press)");
  await p.keyboard.press("Space");
  await p.waitForTimeout(50);
  assert.equal(await hasLoader(p), false);
});

await check("other pages do not use up the loader", async () => {
  const p = await open();
  await p.goto(URL + "nope");
  assert.equal(await hasLoader(p), false, "no loader on the 404 page");
  await p.goto(URL, { waitUntil: "commit" });
  await p.waitForSelector("html[data-loader]");
});

await check("reduced motion: no loader, hero video does not autoplay", async () => {
  const p = await open({ reducedMotion: "reduce" });
  await p.goto(URL);
  assert.equal(await hasLoader(p), false);
  await p.waitForTimeout(500);
  if (await p.$("#hero-video")) assert.ok(await p.$eval("#hero-video", (v) => v.paused), "video stays paused");
});

await check("hero video (if any) plays, and the button pauses it", async () => {
  const p = await open();
  await p.goto(URL);
  if (!(await p.$("#hero-video"))) return console.log("      (no video in public/images/hero)");
  await p.waitForFunction(() => !document.getElementById("hero-video").paused, null, { timeout: 5000 });
  await loaderGone(p);
  await p.getByLabel("Pause video").click();
  assert.ok(await p.$eval("#hero-video", (v) => v.paused), "paused");
  await p.getByLabel("Play video").click();
  assert.ok(await p.$eval("#hero-video", (v) => !v.paused), "playing again");
});

await check("photos come from the folders, with alt text from the name; room chips swap the photo", async () => {
  const p = await open({ reducedMotion: "reduce" });
  await p.goto(URL);
  const card = p.locator("#houses article").first();
  assert.ok(await card.locator('img[alt="Kasthuri Vana, exterior"]').count(), "main photo is file 1");
  await card.getByRole("button", { name: "Kitchen", exact: true }).click();
  assert.ok(await card.locator('img[alt="Kasthuri Vana, kitchen"]').count(), "chip shows the kitchen photo");
  await expectText(card.locator("button[aria-label$=photos]"), "4 / 6");
  assert.equal(await card.getByRole("button", { name: "Kitchen", exact: true }).getAttribute("aria-pressed"), "true");
  assert.equal(await p.$$eval('a[href^="https://wa.me/919611300422?text="]', (as) => as.length) >= 6, true, "WhatsApp links");
});

await check("lightbox opens on the photo shown, arrows move and wrap, Escape closes", async () => {
  const p = await open({ reducedMotion: "reduce" });
  await p.goto(URL);
  const card = p.locator("#houses article").first();
  await card.getByLabel("Open Kasthuri Vana photos").click();
  const dialog = card.locator("dialog[aria-label$=photos]");
  assert.ok(await dialog.evaluate((d) => d.open), "lightbox opens");
  await expectText(dialog, "1 / 6");
  await p.keyboard.press("ArrowRight");
  await expectText(dialog, "2 / 6");
  await p.keyboard.press("ArrowLeft");
  await p.keyboard.press("ArrowLeft");
  await expectText(dialog, "6 / 6");
  await p.keyboard.press("Escape");
  assert.ok(!(await dialog.evaluate((d) => d.open)), "Escape closes");
});

await check("story tour: Watch this room starts at that room; taps and arrows move rooms, hold pauses, Escape closes", async () => {
  const p = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  await p.goto(URL);
  const card = p.locator("#houses article").first();
  const story = p.locator('dialog[aria-label="Kasthuri Vana video tour"]');
  const video = story.locator("video");
  await card.getByRole("button", { name: "Living room", exact: true }).tap();
  await card.getByRole("button", { name: "Watch this room" }).tap();
  assert.ok(await story.evaluate((d) => d.open), "story opens");
  await p.waitForFunction(() => !document.querySelector("dialog[open] video").paused, null, { timeout: 8000 });
  await expectText(story.locator("[aria-live]"), "Living room");
  assert.ok((await video.evaluate((v) => v.currentTime)) >= 18, "starts at the living room");
  await story.getByLabel("Next room").click();
  await expectText(story.locator("[aria-live]"), "Kitchen");
  await p.keyboard.press("ArrowLeft");
  await expectText(story.locator("[aria-live]"), "Living room");
  const zone = await story.getByLabel("Next room").boundingBox();
  await p.mouse.move(zone.x + zone.width / 2, zone.y + zone.height / 2);
  await p.mouse.down();
  await p.waitForTimeout(400);
  assert.ok(await video.evaluate((v) => v.paused), "hold pauses");
  await p.mouse.up();
  await p.waitForTimeout(200);
  assert.ok(!(await video.evaluate((v) => v.paused)), "release resumes");
  await expectText(story.locator("[aria-live]"), "Living room"); // a hold is not a tap
  if (process.env.SHOT) await story.screenshot({ path: process.env.SHOT.replace(/\.png$/, "-story.png") });
  await p.keyboard.press("Escape");
  assert.ok(!(await story.evaluate((d) => d.open)), "Escape closes");
});

await check("phone: houses swipe sideways, snap per card, dots follow; nothing overflows the page", async () => {
  const p = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  await p.goto(URL);
  const deck = p.locator("#houses [aria-roledescription=carousel]");
  await deck.scrollIntoViewIfNeeded();
  assert.equal(await deck.getByLabel("Show Kasthuri Vana").getAttribute("aria-current"), "true");
  await deck.getByLabel("Show Solai Vana").tap();
  await p.waitForTimeout(600);
  assert.equal(await deck.getByLabel("Show Solai Vana").getAttribute("aria-current"), "true", "dot 2 current");
  const left = await p.$eval("#houses [aria-label^='2 of 3']", (c) => Math.round(c.getBoundingClientRect().left));
  assert.ok(left >= 15 && left <= 25, `card 2 snapped to the left edge (${left}px)`);
  assert.ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)), "no page-wide sideways scroll");
  if (process.env.SHOT) await p.locator("#houses").screenshot({ path: process.env.SHOT.replace(/\.png$/, "-phone.png") });
});

await check("desktop: cards stack, story words reveal on scroll", async () => {
  const p = await open();
  await p.goto(URL);
  await loaderGone(p);
  assert.equal(await p.$eval(".story-card", (e) => getComputedStyle(e).position), "sticky");
  await p.locator(".story-card").last().scrollIntoViewIfNeeded();
  await p.waitForTimeout(1500);
  assert.ok((await opacities(p, ".story-card:last-of-type h3 .word")).every((o) => o === "1"));
});

await check("phone: menu opens and closes on a link, cards in normal flow, buttons ≥44px", async () => {
  const p = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  await p.goto(URL);
  assert.equal(await p.$eval(".story-card", (e) => getComputedStyle(e).position), "static");
  await p.click("button[popovertarget=fp-menu]");
  assert.ok(await p.$eval("#fp-menu", (e) => e.matches(":popover-open")), "menu opens");
  await p.click("#fp-menu a[href='#land']");
  assert.ok(!(await p.$eval("#fp-menu", (e) => e.matches(":popover-open"))), "menu closes on link");
  const small = await p.$$eval("a.btn, button", (els) => els.filter((e) => e.offsetParent && e.getBoundingClientRect().height < 44).map((e) => e.textContent.trim() || e.getAttribute("aria-label")));
  assert.deepEqual(small, [], "small tap targets");
});

async function expectText(locator, text) {
  for (let i = 0; i < 20; i++) { if ((await locator.textContent())?.includes(text)) return; await new Promise((r) => setTimeout(r, 50)); }
  assert.fail(`expected "${text}" in: ${await locator.textContent()}`);
}

await browser.close();
server.close();
assert.deepEqual(errors, [], "no page errors or failed requests");
console.log("all checks passed");
