import type { Metadata } from "next";
import { notoSansBengali } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "ExamPrep Bengal — WBCS, WBSSC & Bank Exam Preparation",
    template: "%s · ExamPrep Bengal",
  },
  description:
    "A focused preparation portal for WBPSC (WBCS), WBSSC and IBPS bank exams — full-length mock tests, sectional practice, study notes and performance analytics.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={notoSansBengali.variable}>
      <body>{children}</body>
    </html>
  );
}
