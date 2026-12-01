import type { Metadata, Viewport } from "next";
import { Montserrat } from "next/font/google";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { MobileBar } from "@/components/MobileBar";
import { PublicOnly } from "@/components/PublicOnly";
import { SourceTracker } from "@/components/SourceTracker";
import { Tracking } from "@/components/Tracking";
import { trackingEnabled } from "@/lib/track";
import { SITE } from "@/lib/site";
import { OG_BASE } from "@/lib/seo";
import "./globals.css";

const montserrat = Montserrat({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-montserrat",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: "Cool Down: hlađenje bez leda | Cooldown Adria",
    template: "%s | Cooldown Adria",
  },
  description:
    "Ciljano hlađenje za podršku oporavku. Cool Down snižava temperaturu tkiva za 7 do 10 °C i hladi 2 do 3 sata, bez ozeblina.",
  applicationName: "Cooldown Adria",
  openGraph: OG_BASE,
  robots: SITE.indexable ? { index: true, follow: true } : { index: false, follow: false },
  // Google Search Console: javna oznaka vlasništva domene. Ne uklanjati, inače potvrda prestaje vrijediti.
  verification: {
    google: process.env.NEXT_PUBLIC_GSC_VERIFICATION || "6J1quMefcBSf7ISmNJa0e-GCuQdVdf1kENQsxJnPsCM",
  },
  // Potvrda domene za Meta Business; prazno dok se ne upiše u Vercel.
  ...(process.env.NEXT_PUBLIC_META_DOMAIN_VERIFICATION
    ? { other: { "facebook-domain-verification": process.env.NEXT_PUBLIC_META_DOMAIN_VERIFICATION } }
    : {}),
};

export const viewport: Viewport = {
  themeColor: "#052655",
};

const orgJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Cooldown Adria",
  url: SITE.url,
  logo: `${SITE.url}/logo.svg`,
  email: SITE.email,
  ...(SITE.phone ? { telephone: SITE.phone } : {}),
  description: "Generalni distributer Cool Down AG za Hrvatsku i Sloveniju.",
  areaServed: ["HR", "SI"],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hr" className={montserrat.variable}>
      <body>
        <a href="#sadrzaj" className="skip">
          Preskoči na sadržaj
        </a>
        <PublicOnly>
          <Header />
        </PublicOnly>
        <main id="sadrzaj">{children}</main>
        <PublicOnly>
          <Footer />
          <MobileBar />
          <SourceTracker />
          {trackingEnabled ? <Tracking /> : null}
        </PublicOnly>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }} />
      </body>
    </html>
  );
}
