import fs from "node:fs";
import path from "node:path";
import { captions } from "@/content/captions";

export type Photo = { src: string; alt: string; video?: string };
export type Video = { src: string; poster?: string };

const IMAGE = /\.(webp|avif|jpe?g|png)$/i;
const VIDEO = /\.(mp4|webm)$/i;
const POSTER = /-video\.\w+$/i; // "<house>-video.webp" is a video's poster frame, not a gallery photo
const base = (file: string) => file.replace(/\.\w+$/, "");
const url = (folder: string, file: string) => `/images/${folder}/${encodeURIComponent(file)}`;
const PLACEHOLDER: Photo = { src: "/images/placeholder.webp", alt: "[TODO: photos]" };

/**
 * Photos in public/images/<folder>, read at build time and sorted by file name
 * ("2-x" before "10-x"). Alt text = "<label>, <words of the file name>", unless
 * content/captions.ts overrides it. An empty or missing folder gives one placeholder,
 * so a layout never shows an empty box.
 */
export function getPhotos(folder: string, label?: string): Photo[] {
  const photos = list(folder, IMAGE).filter((file) => !POSTER.test(file)).map((file) => {
    const words = file.replace(IMAGE, "").replace(/^\d+[-_ ]*/, "").replace(/[-_]+/g, " ").trim();
    const text = [label, words].filter(Boolean).join(", ");
    const alt = captions[`${folder}/${file}`] ?? text.charAt(0).toUpperCase() + text.slice(1);
    return { src: url(folder, file), alt };
  });
  return photos.length ? photos : [PLACEHOLDER];
}

/** The first .mp4/.webm in public/images/<folder>, if any, with the image of the same name as its poster. */
export function getVideo(folder: string): Video | undefined {
  const file = list(folder, VIDEO)[0];
  if (!file) return undefined;
  const poster = list(folder, IMAGE).find((f) => base(f) === base(file));
  return { src: url(folder, file), poster: poster && url(folder, poster) };
}

function list(folder: string, type: RegExp) {
  const dir = path.join(process.cwd(), "public", "images", folder);
  return fs.existsSync(dir)
    ? fs.readdirSync(dir).filter((f) => type.test(f)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    : [];
}
