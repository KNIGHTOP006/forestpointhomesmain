import type { Metadata } from "next";
import { Fraunces, Manrope } from "next/font/google";
import { site } from "@/content/site";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-manrope" });
const fraunces = Fraunces({ subsets: ["latin"], weight: ["600"], variable: "--font-fraunces" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: `${site.name}: mud homes on a forest cliff near Bannerghatta`,
  description: `${site.hero.subtitle} ${site.intro.body}`,
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: site.name, locale: "en_IN", url: "/" },
};

// Built only from facts in content/site.ts.
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "LodgingBusiness",
  name: site.name,
  description: site.hero.subtitle,
  url: site.url,
  image: `${site.url}/opengraph-image.jpg`,
  telephone: site.contact.tel,
  email: site.contact.email,
  address: { "@type": "PostalAddress", addressLocality: site.location.text, addressCountry: "IN" },
  hasMap: site.location.mapsUrl,
  sameAs: [`https://instagram.com/${site.contact.instagram}`],
  checkinTime: "14:00",
  checkoutTime: "11:00",
  petsAllowed: true,
  numberOfRooms: 9,
  amenityFeature: ["Air conditioning", "Free Wi-Fi", "Fully equipped kitchen", "Power backup", "Hot water", "Parking", "Lawn", "Watchtower"].map(
    (name) => ({ "@type": "LocationFeatureSpecification", name, value: true }),
  ),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: the boot script in app/page.tsx adds attributes to <html> before React loads.
    <html lang="en" className={`${manrope.variable} ${fraunces.variable}`} suppressHydrationWarning>
      <body className="bg-mud font-sans text-forest-deep antialiased">
        <a href="#main" className="btn sr-only z-50 bg-forest-deep text-mud focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
          Skip to content
        </a>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        {children}
      </body>
    </html>
  );
}
