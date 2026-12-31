import type { ReactNode } from "react";
import { site } from "@/content/site";

/** Every enquiry goes through here. It is a plain WhatsApp link; with JavaScript, EnquiryForm catches the tap and asks for dates first.
 *  `house`: preselects that house in the form. */
export default function EnquireButton({
  message = site.messages.dates,
  house = "",
  className = "",
  children,
}: { message?: string; house?: string; className?: string; children: ReactNode }) {
  return (
    <a href={`https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(message)}`} data-enquire={house} className={`btn ${className}`}>
      {children}
    </a>
  );
}
