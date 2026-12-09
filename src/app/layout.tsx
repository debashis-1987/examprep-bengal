import type { Metadata } from "next";
import { notoSansBengali } from "@/lib/fonts";
import { getLang } from "@/lib/lang";
import "./globals.css";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://chakrabortyenterprise.shop").replace(/\/+$/, "");

const TITLE = "ExamPrep Bengal — WBSSC & Railway Exam Preparation";
const DESCRIPTION =
  "A free preparation portal for WBSSC Group C & D and RRB NTPC / Group D / ALP — full-length mock tests, sectional practice, study notes, daily current affairs and performance analytics.";

export const metadata: Metadata = {
  // metadataBase makes the relative image paths below absolute in the rendered tags - without it
  // WhatsApp and Telegram get no preview image at all.
  metadataBase: new URL(SITE),
  title: {
    default: TITLE,
    template: "%s · ExamPrep Bengal",
  },
  description: DESCRIPTION,
  applicationName: "ExamPrep Bengal",
  openGraph: {
    type: "website",
    siteName: "ExamPrep Bengal",
    url: SITE,
    locale: "en_IN",
    title: TITLE,
    description: DESCRIPTION,
    images: [
      {
        url: "/og-default.png",
        width: 1200,
        height: 630,
        alt: "ExamPrep Bengal — free mock tests for WBSSC Group C & D and RRB NTPC, Group D, ALP",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/og-default.png"],
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // The document language follows the `ep_lang` cookie so `<html lang>` always
  // matches the rendered interface (screen readers, hyphenation, spell-check).
  // Reading the cookie here makes the tree request-rendered, which this app
  // already does for every data-driven page.
  const lang = await getLang();
  return (
    <html lang={lang} className={notoSansBengali.variable}>
      <body>{children}</body>
    </html>
  );
}
