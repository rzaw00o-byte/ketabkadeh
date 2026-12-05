import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { AuthProvider } from "@/components/AuthProvider";

const vazirmatn = localFont({
  src: "./fonts/Vazirmatn.woff2",
  variable: "--font-vazirmatn",
  display: "swap",
  weight: "100 900",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost"),
  title: { default: "کتابکده | فروشگاه کتاب چاپی و الکترونیکی", template: "%s | کتابکده" },
  description:
    "خرید کتاب چاپی با ارسال پستی و کتاب الکترونیکی با دریافت آنی پس از پرداخت؛ جستجو و فیلتر زنده در کاتالوگ کتابکده.",
  openGraph: {
    title: "کتابکده | فروشگاه کتاب",
    description: "خرید کتاب چاپی و الکترونیکی با دریافت آنی پس از پرداخت.",
    siteName: "کتابکده",
    locale: "fa_IR",
    type: "website",
  },
  twitter: { card: "summary" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#b45309",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" className={vazirmatn.variable}>
      <body className="bg-paper font-sans text-ink antialiased">
        <div aria-hidden className="grain-overlay" />
        <AuthProvider>
          <SiteHeader />
          <div className="relative">{children}</div>
          <SiteFooter />
        </AuthProvider>
      </body>
    </html>
  );
}