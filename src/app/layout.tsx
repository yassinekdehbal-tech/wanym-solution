import type { Metadata, Viewport } from "next";
import { Inter, Manrope } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { AdTags } from "@/components/AdTags";
import { AttributionCapture } from "@/components/AttributionCapture";
import { CookieConsent } from "@/components/CookieConsent";
import { Footer } from "@/components/Footer";
import { GoogleTag } from "@/components/GoogleTag";
import { Header } from "@/components/Header";
import { StickyCta } from "@/components/StickyCta";
import { env } from "@/lib/env";
import { getContent } from "@/lib/supabase/content";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter" });
const manrope = Manrope({ subsets: ["latin"], display: "swap", variable: "--font-manrope", weight: ["600", "700", "800"] });

export async function generateMetadata(): Promise<Metadata> {
  const c = await getContent();
  const title = c["site.name"] ?? "WANYM SOLUTION";
  // `site.seo_title` / `site.meta_description` are the SERP-sized versions (≤ 60 / ≤ 160 chars);
  // the tagline and the long description stay for the footer and the JSON-LD.
  const seoTitle = c["site.seo_title"] ?? c["site.tagline"] ?? "Livraison et transport en Île-de-France";
  return {
    metadataBase: new URL(env.siteUrl),
    title: { default: `${seoTitle} · ${title}`, template: `%s · ${title}` },
    description: c["site.meta_description"] ?? c["site.description"],
    openGraph: { type: "website", locale: "fr_FR", siteName: title, images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: title }] },
    robots: { index: true, follow: true },
  };
}

export const viewport: Viewport = { themeColor: "#0b1f3a", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const content = await getContent();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${env.siteUrl}/#organization`,
    name: content["legal.company"] ?? "WANYM SOLUTION",
    url: env.siteUrl,
    telephone: content["contact.phone_e164"],
    email: content["contact.email"],
    description: content["site.description"],
    address: { "@type": "PostalAddress", streetAddress: "121 B avenue de la Division Leclerc", postalCode: "95880", addressLocality: "Enghien-les-Bains", addressCountry: "FR" },
    areaServed: ["Île-de-France", "France", "Europe"],
    openingHours: "Mo-Su 00:00-23:59",
    vatID: content["legal.tva"]?.replace(/\s/g, ""),
    taxID: content["legal.siren"]?.replace(/\s/g, ""),
  };
  return (
    <html lang="fr" className={`${inter.variable} ${manrope.variable}`}>
      <body className="min-h-screen bg-surface pb-16 text-brand-900 antialiased md:pb-0">
        <Header content={content} />
        {children}
        <Footer content={content} />
        <StickyCta content={content} />
        <AttributionCapture />
        <GoogleTag />
        {/* Mesure d'audience Vercel : sans cookie ni identifiant persistant, donc hors bandeau de consentement. */}
        <Analytics />
        <AdTags metaPixelId={env.metaPixelId} linkedinPartnerId={env.linkedinPartnerId} />
        <CookieConsent enabled={Boolean(env.gtagId || env.metaPixelId || env.linkedinPartnerId)} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </body>
    </html>
  );
}
