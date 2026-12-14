import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: {
    default: "LENTERA — Kabupaten Cirebon",
    template: "%s · LENTERA",
  },
  description:
    "LENTERA (Layanan Peta Taman Baca dan Acara Literasi) Kabupaten Cirebon: dashboard TKM hasil survei, peta taman baca, kegiatan literasi, dan berita acara.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${jakarta.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
