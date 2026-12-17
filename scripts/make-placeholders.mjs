// One-off: writes labelled placeholder photos into public/images/. Replace each file with a real
// photo of the same name (or any name with the same number) and delete this script when done.
import { chromium } from "playwright-core";
import fs from "node:fs";

const set = (folder, names, w, h, tone) => names.map((n) => ({ file: `public/images/${folder}/${n}`, w, h, tone }));
const houses = ["01-exterior", "02-bay-window-bedroom", "03-living-room", "04-kitchen", "05-bedroom", "06-balcony-view"];
const jobs = [
  ...set("hero", ["01-cliff-view.webp"], 2000, 1125, ["#c9a27c", "#3a5a40"]),
  ...set("kasthuri-vana", houses.map((n) => n + ".webp"), 1600, 1200, ["#d9c3a5", "#4b6a50"]),
  ...set("solai-vana", houses.map((n) => n.replace("bay-window-", "") + ".webp"), 1600, 1200, ["#e3d6c2", "#6f8463"]),
  ...set("bangaru-vana", houses.map((n) => n.replace("bay-window-", "") + ".webp"), 1600, 1200, ["#e8d2b0", "#8a6a4a"]),
  ...set("story", ["01-mud-wall.webp", "02-orchard.webp", "03-cliff-view.webp"], 1200, 1200, ["#d9c3a5", "#5c7a60"]),
  ...set("nearby", ["01-bannerghatta-national-park.webp", "02-bannerghatta-biological-park.webp", "03-butterfly-park.webp", "04-nearby-place.webp"], 1200, 900, ["#e4e3cc", "#6f8463"]),
  ...set("land", ["map.webp"], 1600, 800, ["#3a5a40", "#24382a"]),
  { file: "public/images/placeholder.webp", w: 1600, h: 1200, tone: ["#e3d6c2", "#9aa58f"] },
  { file: "app/opengraph-image.jpg", w: 1200, h: 630, tone: ["#c9a27c", "#24382a"], type: "image/jpeg" },
];

const browser = await chromium.launch({ executablePath: process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe" });
const page = await browser.newPage();
for (const j of jobs) {
  const label = j.file.replace(/^public\/images\/|^app\//, "");
  const b64 = await page.evaluate(({ w, h, tone, label, type }) => {
    const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
    const x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, tone[0]); g.addColorStop(1, tone[1]);
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = "rgba(36,56,42,.35)";
    x.beginPath(); x.moveTo(0, h * .7); x.lineTo(w * .25, h * .58); x.lineTo(w * .5, h * .68); x.lineTo(w * .78, h * .52); x.lineTo(w, h * .62); x.lineTo(w, h); x.lineTo(0, h); x.fill();
    x.fillStyle = "rgba(255,255,255,.85)"; x.textAlign = "center";
    x.font = `600 ${Math.round(h / 22)}px sans-serif`; x.fillText("PLACEHOLDER", w / 2, h * .42);
    x.font = `400 ${Math.round(h / 30)}px sans-serif`; x.fillText(label, w / 2, h * .42 + h / 18);
    x.fillText(`${w} × ${h}`, w / 2, h * .42 + h / 10);
    return c.toDataURL(type ?? "image/webp", 0.8).split(",")[1];
  }, { ...j, label });
  fs.mkdirSync(j.file.slice(0, j.file.lastIndexOf("/")), { recursive: true });
  fs.writeFileSync(j.file, Buffer.from(b64, "base64"));
}
await browser.close();
console.log(`wrote ${jobs.length} placeholders`);
