import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Barlow, Barlow_Condensed } from "next/font/google";
import { SiteFooter } from "@/components/site-footer";
import { MobileNav } from "@/components/mobile-nav";
import { SiteHeader } from "@/components/site-header";
import { SITE_NAME } from "@/lib/site";
import "./globals.css";

const barlow = Barlow({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
});

/** Alamat situs untuk gambar pratinjau tautan: domain produksi Vercel bila ada. */
function siteUrl() {
  const host =
    process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
  return new URL(host ? `https://${host}` : "http://localhost:3000");
}

const description = `Klasemen, jadwal, dan hasil pertandingan liga internal ${SITE_NAME}.`;

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: {
    default: `Klasemen dan jadwal | ${SITE_NAME}`,
    template: `%s | ${SITE_NAME}`,
  },
  description,
  applicationName: SITE_NAME,
  // Pratinjau saat tautan dibagikan; gambarnya dari app/opengraph-image.png.
  openGraph: {
    siteName: SITE_NAME,
    title: SITE_NAME,
    description,
    locale: "id_ID",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
  appleWebApp: {
    capable: true,
    title: "Bani Ismail FC",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#021347",
  // Supaya menu bawah bisa memberi jarak dari garis gestur iPhone.
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${barlow.variable} ${barlowCondensed.variable} antialiased`}
    >
      <body className="flex min-h-dvh flex-col">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
        <Suspense fallback={null}>
          <MobileNav />
        </Suspense>
      </body>
    </html>
  );
}
