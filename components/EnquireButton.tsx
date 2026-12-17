import type { ReactNode } from "react";
import { site } from "@/content/site";

/** Every enquiry goes through here, so a booking page can replace WhatsApp later in one place. */
export default function EnquireButton({
  message = site.messages.dates,
  className = "",
  children,
}: { message?: string; className?: string; children: ReactNode }) {
  return (
    <a href={`https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(message)}`} className={`btn ${className}`}>
      {children}
    </a>
  );
}
