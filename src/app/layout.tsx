import type { Metadata } from "next";
import { Suspense } from "react";
import { Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { createClient } from "@/lib/supabase/server";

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
            Dashboard
          </Link>
          <form action="/auth/signout" method="post">
            <button className="text-xs text-slate-500 hover:text-brand">Keluar</button>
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
    <html lang="id" className={`${jakarta.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <header className="border-b border-line bg-card/90 backdrop-blur sticky top-0 z-40 shadow-[0_4px_20px_-2px_rgba(15,94,92,0.06)]">
          <div className="mx-auto max-w-6xl px-4">
            <div className="flex h-14 items-center justify-between gap-4">
              <Link href="/" className="flex items-center gap-2.5 shrink-0">
                <span className="grid h-8 w-8 place-items-center rounded-md bg-brand text-white shadow-[0_2px_8px_-1px_rgba(15,94,92,0.4)]">
                  <svg
                    viewBox="0 0 24 24"
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 2v2" />
                    <path d="M8 5h8" />
                    <path d="M9.5 5 8 7h8l-1.5-2" />
                    <path d="M7.5 7h9l-1 11.5a1.5 1.5 0 0 1-1.5 1.4h-4a1.5 1.5 0 0 1-1.5-1.4Z" />
                    <path d="M12 10v5" />
                    <path d="M10.5 12.5h3" />
                  </svg>
                </span>
                <span className="text-base font-extrabold uppercase tracking-[0.08em] text-brand">
                  LENTERA
                </span>
              </Link>

              <nav className="hidden md:flex items-center gap-1">
                {NAV.map((n) => (
                  <Link
                    key={n.href}
                    href={n.href}
                    className="rounded-md px-3 py-1.5 text-sm text-slate-400 hover:bg-brand-tint hover:text-brand"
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
                className="whitespace-nowrap rounded-md px-2.5 py-1 text-xs text-slate-400 hover:bg-brand-tint"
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
            <p className="font-semibold text-slate-400">
              LENTERA — Layanan Peta Taman Baca dan Acara Literasi Kabupaten Cirebon.
            </p>
            <p>Dinas Perpustakaan dan Kearsipan Kabupaten Cirebon.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
