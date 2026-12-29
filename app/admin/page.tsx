import type { Metadata } from "next";
import Portal from "@/components/admin/Portal";
import { site } from "@/content/site";
import { getPhotos } from "@/lib/media";

export const metadata: Metadata = {
  title: "Admin | Forest Point Homes",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  // Each house's main photo, for the house cards in the booking form.
  const photos = Object.fromEntries(site.houses.list.map((h) => [h.slug, getPhotos(h.slug)[0]?.src ?? ""]));
  return <Portal photos={photos} />;
}
