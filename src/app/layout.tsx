import type { Metadata } from "next";
import { notoSansBengali } from "@/lib/fonts";
import { getLang } from "@/lib/lang";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "ExamPrep Bengal — WBSSC, Railway & Bank Exam Preparation",
    template: "%s · ExamPrep Bengal",
  },
  description:
    "A free preparation portal for WBSSC Group C & D, RRB NTPC / Group D / ALP and IBPS bank exams — full-length mock tests, sectional practice, study notes, daily current affairs and performance analytics.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // The document language follows the `ep_lang` cookie so `<html lang>` always
  // matches the rendered interface (screen readers, hyphenation, spell-check).
  // Reading the cookie here makes the tree request-rendered, which this app
  // already does for every data-driven page.
  const lang = getLang();
  return (
    <html lang={lang} className={notoSansBengali.variable}>
      <body>{children}</body>
    </html>
  );
}
