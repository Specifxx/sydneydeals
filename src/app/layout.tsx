import type { Metadata, Viewport } from "next";

import { MobileNav } from "@/components/mobile-nav";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SITE_URL } from "@/lib/utils";

import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "SydneyDeals — the best bargains in Sydney, voted by locals",
    template: "%s · SydneyDeals",
  },
  description:
    "Community-driven deals, discounts, coupon codes and freebies for Sydney. Filter by suburb, vote on what's actually a bargain, and never miss a local special.",
  keywords: [
    "sydney deals",
    "sydney bargains",
    "discounts sydney",
    "coupon codes australia",
    "freebies sydney",
    "cheap sydney",
  ],
  openGraph: {
    type: "website",
    siteName: "SydneyDeals",
    locale: "en_AU",
    url: SITE_URL,
    title: "SydneyDeals — the best bargains in Sydney",
    description:
      "Community-driven deals, discounts and freebies for Sydney. Filter by suburb and vote on what's actually a bargain.",
  },
  twitter: { card: "summary_large_image", title: "SydneyDeals", description: "The best bargains in Sydney, voted by locals." },
  alternates: { types: { "application/rss+xml": `${SITE_URL}/rss.xml` } },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfcfd" },
    { media: "(prefers-color-scheme: dark)", color: "#151b23" },
  ],
  width: "device-width",
  initialScale: 1,
};

/**
 * Applies the stored theme before first paint. Inline and synchronous on
 * purpose — anything async here means a white flash on a dark-mode reload.
 */
const THEME_SCRIPT = `
(function () {
  try {
    var stored = localStorage.getItem('theme');
    var dark = stored === 'dark' ||
      ((!stored || stored === 'system') &&
        window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (dark) {
      document.documentElement.classList.add('dark');
      document.documentElement.style.colorScheme = 'dark';
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-AU" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-dvh">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-3 focus:py-2 focus:text-sm focus:text-brand-fg"
        >
          Skip to content
        </a>

        <SiteHeader />
        <main id="main" className="mx-auto max-w-6xl px-3 pb-24 pt-4 sm:px-4 lg:pb-10">
          {children}
        </main>
        <SiteFooter />
        <MobileNav />
      </body>
    </html>
  );
}
