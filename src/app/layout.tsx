import type { Metadata, Viewport } from "next";
import { Suspense, ViewTransition } from "react";
import { Inter, Source_Serif_4 } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { MobileTabBar } from "@/components/mobile-tab-bar";
import { SiteFooter } from "@/components/site-footer";
import { I18nProvider } from "@/lib/i18n/client";
import { getDictionary, getLocale, tFor } from "@/lib/i18n/server";
import "./globals.css";

// Both faces cover Azerbaijani (ə, ğ, ı) and Cyrillic.
const sansFont = Inter({ variable: "--font-inter", subsets: ["latin", "latin-ext", "cyrillic"] });
const displayFont = Source_Serif_4({
  variable: "--font-display",
  subsets: ["latin", "latin-ext", "cyrillic"],
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://schedule.az";
const OG_LOCALE = { az: "az_AZ", en: "en_US", ru: "ru_RU" };

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = tFor(locale);
  const title = t("Schedule.az, book appointments in Baku");
  const description = t(
    "Book restaurants, barbershops, salons, spas and other services in Baku online, with real open times.",
  );
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: title, template: "%s | Schedule.az" },
    description,
    applicationName: "Schedule.az",
    appleWebApp: { capable: true, title: "Schedule.az", statusBarStyle: "default" },
    alternates: { canonical: "/" },
    robots: { index: true, follow: true },
    openGraph: { title, description, url: "/", siteName: "Schedule.az", type: "website", locale: OG_LOCALE[locale] },
    twitter: { card: "summary_large_image", title, description },
  };
}

export const viewport: Viewport = { themeColor: "#fbf9f5", viewportFit: "cover" };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  return (
    <html
      lang={locale}
      data-scroll-behavior="smooth"
      className={`${sansFont.variable} ${displayFont.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <I18nProvider locale={locale} dictionary={getDictionary(locale)}>
          {/* Crossfades every navigation and server update, language switch included. */}
          <ViewTransition default="page">{children}</ViewTransition>
          <SiteFooter />
          <Suspense fallback={null}>
            <MobileTabBar />
          </Suspense>
          <Toaster position="top-center" />
        </I18nProvider>
      </body>
    </html>
  );
}
