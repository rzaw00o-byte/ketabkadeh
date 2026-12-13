
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { themeBootstrap } from "@/lib/theme";
import PwaRegistration from "@/components/PwaRegistration";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { AuthProvider } from "@/components/AuthProvider";
import { CartProvider } from "@/components/CartProvider";
import { SITE_URL } from "@/lib/seo/metadata";

const vazirmatn = localFont({
  src: "./fonts/Vazirmatn.woff2",
  variable: "--font-vazirmatn",
  display: "swap",
  weight: "100 900",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),

  title: {
    default: "کتابکده | فروشگاه کتاب چاپی و الکترونیکی",
    template: "%s | کتابکده",
  },

  description:
    "خرید کتاب چاپی با ارسال پستی و کتاب الکترونیکی با دریافت آنی پس از پرداخت، جستجو و فیلتر زنده در کاتالوگ کتابکده.",

  openGraph: {
    title: "کتابکده | فروشگاه کتاب",
    description:
      "خرید کتاب چاپی و الکترونیکی با دریافت آنی پس از پرداخت.",
    siteName: "کتابکده",
    locale: "fa_IR",
    type: "website",
  },

  icons: { apple: "/pwa-192.png" },

  twitter: {
    card: "summary",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#b45309",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="fa"
      dir="rtl"
      className={vazirmatn.variable}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
      </head>
      <body className="bg-paper font-sans text-ink antialiased">
        <div aria-hidden className="grain-overlay" />
        <PwaRegistration />

        <AuthProvider>
          <CartProvider>
            <SiteHeader />

            <div className="relative">
              {children}
            </div>

            <SiteFooter />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
