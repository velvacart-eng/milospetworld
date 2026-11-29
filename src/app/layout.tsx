import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Roboto, Roboto_Condensed } from "next/font/google";
import { Header, Footer } from "@/components/layout/footer";
import { AuthHashHandler } from "@/components/auth-hash-handler";
import { siteConfig } from "@/config/site";
import { isIndexable, organizationJsonLd, websiteJsonLd } from "@/lib/seo";
import "./globals.css";

const roboto = Roboto({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-roboto",
  display: "swap",
});

const robotoCondensed = Roboto_Condensed({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-roboto-condensed",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  icons: {
    icon: [
      { url: "/graphics/branding/profile-icon.webp", type: "image/webp" },
      { url: "/brand/favicon.svg", type: "image/svg+xml" },
    ],
    apple: "/brand/favicon.svg",
  },
  title: {
    default: `${siteConfig.name} — ${siteConfig.tagline}`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  openGraph: {
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.name} — ${siteConfig.tagline}`,
    description: siteConfig.description,
  },
  robots: isIndexable() ? undefined : { index: false, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#245C46",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-US" className={`${roboto.variable} ${robotoCondensed.variable}`}>
      <body className="flex min-h-dvh flex-col font-body">
        <Script id="clickbank-tracking" strategy="afterInteractive">
          {`window.clickbank = { vendor: "milospet" };`}
        </Script>
        <Script src="https://scripts.clickbank.net/hop.min.js" strategy="afterInteractive" />
        <Script id="impact-radius" strategy="afterInteractive">
          {`(function(i,m,p,a,c,t){c.ire_o=p;c[p]=c[p]||function(){(c[p].a=c[p].a||[]).push(arguments)};t=a.createElement(m);var z=a.getElementsByTagName(m)[0];t.async=1;t.src=i;z.parentNode.insertBefore(t,z)})('https://utt.impactcdn.com/P-A8348038-0c1d-4e84-9457-07b53084d4221.js','script','impactStat',document,window);impactStat('transformLinks');impactStat('trackImpression');`}
        </Script>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify([organizationJsonLd(), websiteJsonLd()]),
          }}
        />
        <Header />
        <AuthHashHandler />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
