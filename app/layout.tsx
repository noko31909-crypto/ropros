import type { Metadata, Viewport } from "next";
import { PageViews } from "@/components/analytics/page-views";
import { Gloock, IBM_Plex_Sans, JetBrains_Mono, Noto_Serif_Display } from "next/font/google";
import { SiteHeader } from "@/components/nav/site-header";
import { SiteFooter } from "@/components/nav/site-footer";
import { TabBar } from "@/components/nav/tab-bar";
import { LocaleProvider } from "@/components/i18n/locale-provider";
import { AuthProvider } from "@/components/auth/auth-provider";
import { WorkbenchProvider } from "@/components/workbench/workbench-provider";
import { SavedProvider } from "@/components/saved/saved-provider";
import { ToastProvider } from "@/components/ui/toast";
import { getLocale } from "@/lib/i18n/server";
import { common } from "@/lib/i18n/messages/common";
import { LOCALE_TAG } from "@/lib/i18n/config";
import { siteUrl } from "@/lib/site";
import { OfflineBoot } from "@/components/offline/offline-boot";
import { cookies } from "next/headers";
import { THEME_COOKIE, parseTheme } from "@/lib/theme";
import "./globals.css";

const plex = IBM_Plex_Sans({ subsets: ["latin", "cyrillic", "cyrillic-ext"], weight: ["400", "500", "600", "700"], variable: "--font-plex-sans", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin", "cyrillic", "cyrillic-ext"], weight: ["400", "500"], variable: "--font-jetbrains", display: "swap" });
const gloock = Gloock({ subsets: ["latin"], weight: "400", variable: "--font-gloock", display: "swap" });
/** Gloock has no Cyrillic: Russian and Kazakh headlines use this display serif instead (Kazakh letters are in cyrillic-ext). */
const serifCyr = Noto_Serif_Display({ subsets: ["latin", "cyrillic", "cyrillic-ext"], weight: "500", variable: "--font-serif-cyr", display: "swap", preload: false });

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: { default: "ropros — hardware builds for engineers", template: "%s · ropros" },
  description: "Arduino, ESP32 and Raspberry Pi build guides with wiring diagrams, code and a finder that matches the parts you own.",
  openGraph: { siteName: "ropros", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#0f0f12", colorScheme: "dark light", viewportFit: "cover" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value);
  const t = common[locale];
  return (
    <html lang={LOCALE_TAG[locale]} data-theme={theme} className={`${plex.variable} ${mono.variable} ${gloock.variable} ${serifCyr.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <OfflineBoot />
        <LocaleProvider initial={locale}>
          <ToastProvider>
            <AuthProvider>
              <WorkbenchProvider>
                <SavedProvider>
                  <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-ink-950">
                    {t.skip}
                  </a>
                  <SiteHeader />
                  <main id="main" className="flex-1">{children}</main>
                  <SiteFooter />
                  <TabBar />
                </SavedProvider>
              </WorkbenchProvider>
            </AuthProvider>
          </ToastProvider>
        </LocaleProvider>
        <PageViews />
      </body>
    </html>
  );
}
