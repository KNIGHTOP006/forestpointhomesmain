import type { NextConfig } from "next";

// Static export for Vercel; no image server, so photos must be uploaded web-sized (see README).
export default { output: "export", images: { unoptimized: true } } satisfies NextConfig;
