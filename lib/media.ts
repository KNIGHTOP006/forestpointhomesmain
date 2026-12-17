import fs from "node:fs";
import path from "node:path";
import { captions } from "@/content/captions";

export type Photo = { src: string; alt: string };

const IMAGE = /\.(webp|avif|jpe?g|png)$/i;
const PLACEHOLDER: Photo = { src: "/images/placeholder.webp", alt: "[TODO: photos]" };

/**
 * Photos in public/images/<folder>, read at build time and sorted by file name
 * ("2-x" before "10-x"). Alt text = "<label>, <words of the file name>", unless
 * content/captions.ts overrides it. An empty or missing folder gives one placeholder,
 * so a layout never shows an empty box.
 */
export function getPhotos(folder: string, label?: string): Photo[] {
  const photos = list(folder, IMAGE).map((file) => {
    const words = file.replace(IMAGE, "").replace(/^\d+[-_ ]*/, "").replace(/[-_]+/g, " ").trim();
    const text = [label, words].filter(Boolean).join(", ");
    const alt = captions[`${folder}/${file}`] ?? text.charAt(0).toUpperCase() + text.slice(1);
    return { src: `/images/${folder}/${encodeURIComponent(file)}`, alt };
  });
  return photos.length ? photos : [PLACEHOLDER];
}

/** The first .mp4/.webm in public/images/<folder>, if any (the hero uses one; its photo is the poster). */
export function getVideo(folder: string): string | undefined {
  const file = list(folder, /\.(mp4|webm)$/i)[0];
  return file && `/images/${folder}/${encodeURIComponent(file)}`;
}

function list(folder: string, type: RegExp) {
  const dir = path.join(process.cwd(), "public", "images", folder);
  return fs.existsSync(dir)
    ? fs.readdirSync(dir).filter((f) => type.test(f)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    : [];
}
