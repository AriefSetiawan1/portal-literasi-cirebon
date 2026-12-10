import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { createClient } from "@/lib/supabase/server";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Portal Literasi Kabupaten Cirebon",
  description:
    "Dashboard TKM hasil survei, peta taman baca, kegiatan literasi, dan berita acara Kabupaten Cirebon.",
};

const NAV = [
  { href: "/", label: "Beranda" },
  { href: "/dashboard", label: "Dashboard TKM" },
  { href: "/peta", label: "Peta Literasi" },
  { href: "/berita-acara", label: "Berita Acara" },
  { href: "/survei", label: "Survei TKM" },
];

async function sesi() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;
    const { data } = await supabase.from("profiles").select("nama, role").eq("id", user.id).maybeSingle();
    return { email: user.email, nama: data?.nama ?? user.email, role: data?.role };
  } catch {
    return null;
  }
}

async function SesiNav() {
  const user = await sesi();
  const area = user?.role === "admin" ? "/admin" : user?.role === "pengelola" ? "/kelola" : null;

  return (
    <div className="flex items-center gap-2">
      {area ? (
        <>
          <Link href={area} className="btn-ghost !px-3 !py-1.5 text-xs">
            {user?.role === "admin" ? "Panel Admin" : "Panel Pengelola"}
          </Link>
          <form action="/auth/signout" method="post">
            <button className="text-xs text-slate-500 hover:text-slate-300">Keluar</button>
          </form>
        </>
      ) : (
        <Link href="/login" className="btn-ghost !px-3 !py-1.5 text-xs">
          Masuk
        </Link>
      )}
    </div>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur sticky top-0 z-40">
          <div className="mx-auto max-w-6xl px-4">
            <div className="flex h-14 items-center justify-between gap-4">
              <Link href="/" className="flex items-center gap-2.5 shrink-0">
                <span className="grid h-7 w-7 place-items-center rounded-md bg-indigo-600 text-xs font-bold">
                  LC
                </span>
                <span className="text-sm font-semibold tracking-tight">
                  Literasi Cirebon
                </span>
              </Link>

              <nav className="hidden md:flex items-center gap-1">
                {NAV.map((n) => (
                  <Link
                    key={n.href}
                    href={n.href}
                    className="rounded-md px-3 py-1.5 text-sm text-slate-400 hover:bg-slate-900 hover:text-white"
                  >
                    {n.label}
                  </Link>
                ))}
              </nav>

              <div className="flex items-center gap-2">
                <Suspense
                  fallback={
                    <Link href="/login" className="btn-ghost !px-3 !py-1.5 text-xs">
                      Masuk
                    </Link>
                  }
                >
                  <SesiNav />
                </Suspense>
              </div>
            </div>
          </div>
          <nav className="md:hidden flex gap-1 overflow-x-auto px-3 pb-2">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className="whitespace-nowrap rounded-md px-2.5 py-1 text-xs text-slate-400 hover:bg-slate-900"
              >
                {n.label}
              </Link>
            ))}
          </nav>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="border-t border-slate-800 mt-16">
          <div className="mx-auto max-w-6xl px-4 py-8 text-xs text-slate-500 space-y-1.5">
            <p>
              Nilai TKM pada portal ini adalah <strong className="text-slate-400">TKM Hasil Survei
              Portal Literasi Kabupaten Cirebon</strong>, dihitung dari respons kuesioner yang masuk
              ke portal. Bukan angka resmi Perpusnas.
            </p>
            <p>Dinas Perpustakaan dan Kearsipan Kabupaten Cirebon.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
