import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WAFILO — ولاء يدوم، وعملاء يعودون",
  description: "منصة الولاء والمكافآت الرقمية التي تساعد الأنشطة التجارية على بناء علاقات أقوى مع عملائها.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
