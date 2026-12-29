"use client";

import { useEffect, useState } from "react";
import { site } from "@/content/site";
import { guestMessage, received, waNumber, type Payment } from "@/lib/bookings";
import { KINDS, caption, cardText, jpegToPdf, type Card, type Kind } from "@/lib/card";
import type { Row } from "./Owner";

const place = { name: site.name, location: site.location.text, maps: site.location.mapsUrl, phone: site.contact.phone, domain: site.domain };
const C = { deep: "#24382A", forest: "#3A5A40", mud: "#F3ECE1", sand: "#D9C3A5", ink: "#3E4A3F", label: "#5C6E56", laterite: "#9A5230" };
const W = 1080, PAD = 72;

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > width && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  return [...lines, line];
}

/** Draws the card on a canvas: photo header, details, notes, contact footer. Returns it cropped to its height. */
async function draw(card: Card, photo: string | undefined) {
  await document.fonts.ready;
  const font = getComputedStyle(document.body).fontFamily; // Manrope, as on the site
  const canvas = Object.assign(document.createElement("canvas"), { width: W, height: 4000 });
  const ctx = canvas.getContext("2d")!;
  const type = (size: number, weight = 400, color = C.ink, spacing = "0px") => {
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.fillStyle = color;
    ctx.letterSpacing = spacing;
  };
  ctx.fillStyle = C.mud;
  ctx.fillRect(0, 0, W, canvas.height);

  // Header: the house photo, darkened at the bottom so the title reads
  const head = 620;
  ctx.fillStyle = C.deep;
  ctx.fillRect(0, 0, W, head);
  if (photo) {
    try {
      const img = new Image();
      img.src = photo;
      await img.decode();
      const s = Math.max(W / img.naturalWidth, head / img.naturalHeight);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, head); // keep the photo inside the header
      ctx.clip();
      ctx.drawImage(img, (W - img.naturalWidth * s) / 2, (head - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
      ctx.restore();
    } catch {} // no photo: the plain dark header still works
  }
  const shade = ctx.createLinearGradient(0, 120, 0, head);
  shade.addColorStop(0, "rgba(36,56,42,0)");
  shade.addColorStop(1, "rgba(36,56,42,0.92)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, head);
  type(26, 600, C.mud, "3px");
  ctx.fillText("FOREST POINT HOMES", PAD, head - 150);
  type(84, 600, C.mud, "-1px");
  ctx.fillText(card.title, PAD, head - 60);
  // Booking reference on a dark pill, readable over any photo
  type(26, 600, C.mud, "2px");
  const refW = ctx.measureText(card.ref).width + 48;
  ctx.fillStyle = "rgba(36,56,42,0.8)";
  ctx.beginPath();
  ctx.roundRect(W - PAD - refW, 44, refW, 56, 28);
  ctx.fill();
  ctx.fillStyle = C.mud;
  ctx.fillText(card.ref, W - PAD - refW + 24, 82);

  // Lead line
  let y = head + 90;
  type(36, 400, C.ink);
  for (const line of wrap(ctx, card.lead, W - 2 * PAD)) {
    ctx.fillText(line, PAD, y);
    y += 50;
  }

  // Details in a white panel: label left, value right (wrapped)
  y += 20;
  const labelW = 250, valueW = W - 2 * PAD - 2 * 40 - labelW;
  type(34, 600, C.deep);
  const rows = card.rows.map(([label, value]) => ({ label, lines: wrap(ctx, value, valueW) }));
  const panelH = rows.reduce((h, r) => h + r.lines.length * 46 + 44, 0) + 20;
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.roundRect(PAD, y, W - 2 * PAD, panelH, 32);
  ctx.fill();
  let ry = y + 22;
  rows.forEach((r, i) => {
    if (i) {
      ctx.fillStyle = C.sand;
      ctx.fillRect(PAD + 40, ry, W - 2 * PAD - 80, 2);
    }
    type(24, 600, C.label, "2px");
    ctx.fillText(r.label.toUpperCase(), PAD + 40, ry + 52);
    type(34, 600, r.label.startsWith("Balance") && !r.lines[0].startsWith("Nil") ? C.laterite : C.deep);
    r.lines.forEach((line, j) => ctx.fillText(line, PAD + 40 + labelW, ry + 54 + j * 46));
    ry += r.lines.length * 46 + 44;
  });
  y += panelH + 70;

  // Notes: rules, food, directions
  for (const note of card.notes) {
    type(24, 600, C.label, "2px");
    ctx.fillText(note.head.toUpperCase(), PAD, y);
    y += 52;
    type(32, 400, C.ink);
    for (const item of note.lines)
      for (const [j, line] of wrap(ctx, item, W - 2 * PAD - 40).entries()) {
        if (!j) {
          ctx.fillStyle = C.forest;
          ctx.beginPath();
          ctx.arc(PAD + 8, y - 11, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = C.ink;
        }
        ctx.fillText(line, PAD + 40, y);
        y += 46;
      }
    y += 40;
  }

  // Footer band
  y += 10;
  ctx.fillStyle = C.deep;
  ctx.fillRect(0, y, W, 150);
  type(30, 600, C.mud);
  ctx.fillText(card.footer, PAD, y + 70);
  type(26, 400, C.sand);
  ctx.fillText(`${place.location} · A home rooted in nature.`, PAD, y + 112);
  y += 150;

  const out = Object.assign(document.createElement("canvas"), { width: W, height: y });
  out.getContext("2d")!.drawImage(canvas, 0, 0);
  return out;
}

type Made = { url: string; jpg: File; pdf: File; text: string };

async function make(kind: Kind, b: Row, p: Payment, photo?: string): Promise<Made> {
  const card = cardText(kind, b, p, place);
  const canvas = await draw(card, photo);
  const blob = await new Promise<Blob>((ok, fail) => canvas.toBlob((x) => (x ? ok(x) : fail(new Error("Could not make the image."))), "image/jpeg", 0.9));
  const pdf = jpegToPdf(new Uint8Array(await blob.arrayBuffer()), canvas.width, canvas.height);
  const name = `forest-point-${card.ref}-${kind}`;
  return {
    url: URL.createObjectURL(blob),
    jpg: new File([blob], `${name}.jpg`, { type: "image/jpeg" }),
    pdf: new File([pdf as BlobPart], `${name}.pdf`, { type: "application/pdf" }),
    text: caption(kind, b, p, place),
  };
}

function save(file: File) {
  const url = URL.createObjectURL(file);
  Object.assign(document.createElement("a"), { href: url, download: file.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Owner only: pick a document, see it, then share it to the guest on WhatsApp as an image or a PDF. */
export default function GuestSend({ b, p, photos }: { b: Row; p: Payment; photos: Record<string, string> }) {
  const kinds = KINDS.filter(([k]) => (k === "receipt" ? p.entries.length > 0 : k === "paid" ? b.paid : true));
  const [kind, setKind] = useState<Kind>("confirm");
  const [made, setMade] = useState<Made | null>(null);
  const [error, setError] = useState("");
  const left = p.total - received(p);
  const key = JSON.stringify([kind, b, p]); // remake when the booking or its payments change

  useEffect(() => {
    let gone = false;
    let url = "";
    setMade(null);
    make(kind, b, p, photos[b.houses[0]])
      .then((m) => {
        if (gone) return URL.revokeObjectURL(m.url);
        url = m.url;
        setMade(m);
      })
      .catch(() => setError("Could not make the card. Reload the page and try again."));
    return () => {
      gone = true;
      if (url) URL.revokeObjectURL(url);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  async function share(file: File) {
    setError("");
    if (!navigator.canShare?.({ files: [file] })) return save(file); // computers: download instead
    try {
      await navigator.share({ files: [file], text: made!.text });
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError("Sharing did not work. Use Save, then attach it in WhatsApp.");
    }
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Document">
        {kinds.map(([k, label]) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className="chip">{label}</button>)}
      </div>
      <div className="grid items-start gap-5 md:grid-cols-[minmax(0,20rem)_1fr]">
        <div className="overflow-hidden rounded-2xl bg-sand/40 shadow-sm">
          {made ? <img src={made.url} alt={`Preview: ${KINDS.find(([k]) => k === kind)![1]} for ${b.guest}`} className="w-full" /> : <p role="status" className="grid aspect-[2/3] place-items-center text-ink-soft">Making the card…</p>}
        </div>
        <div className="grid gap-3">
          <button type="button" disabled={!made} onClick={() => share(made!.jpg)} className="btn bg-forest-deep text-mud disabled:opacity-50">Share image</button>
          <button type="button" disabled={!made} onClick={() => share(made!.pdf)} className="btn border border-forest/30 text-forest disabled:opacity-50">Share PDF</button>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={!made} onClick={() => save(made!.jpg)} className="btn min-h-11 px-4 text-forest underline-offset-4 hover:underline">Save image</button>
            <button type="button" disabled={!made} onClick={() => save(made!.pdf)} className="btn min-h-11 px-4 text-forest underline-offset-4 hover:underline">Save PDF</button>
          </div>
          <p role="alert" className="text-laterite empty:hidden">{error}</p>
          <p className="text-sm text-ink-soft">
            Share opens your phone's share menu: choose WhatsApp, then the guest. If the guest isn't saved in your contacts, tap Save, open their chat below, and attach the file there.
          </p>
          <div className="flex flex-wrap gap-2 border-t border-sand/70 pt-3">
            <a href={`https://wa.me/${waNumber(p.phone)}?text=${encodeURIComponent(made?.text ?? "")}`} target="_blank" rel="noopener noreferrer" className="btn min-h-11 border border-forest/30 px-4 text-forest">Open chat with guest</a>
            {left > 0 && (
              <a href={`https://wa.me/${waNumber(p.phone)}?text=${encodeURIComponent(guestMessage("reminder", b, p, place))}`} target="_blank" rel="noopener noreferrer" className="btn min-h-11 border border-forest/30 px-4 text-forest">Balance reminder (text)</a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
