"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Ikon from "./Ikon";

export type MenuItem = { href: string; label: string; ikon?: string };

export default function DashboardShell({
  role,
  kicker,
  menu,
  nama,
  email,
  children,
}: {
  role: "admin" | "pengelola";
  kicker: string;
  menu: MenuItem[];
  nama: string;
  email?: string | null;
  children: React.ReactNode;
}) {
  const path = usePathname();
  const root = role === "admin" ? "/admin" : "/kelola";
  const awal = nama
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  const aktifUntuk = (href: string) => (href === root ? path === href : path.startsWith(href));

  return (
    <div className="min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-50 hidden w-64 flex-col justify-between border-r border-line bg-card lg:flex">
        <div className="flex flex-col">
          <div className="flex h-16 items-center gap-2.5 border-b border-line px-4">
            <Image
              src="/logo-portal-literasi.png"
              alt=""
              width={248}
              height={131}
              className="h-9 w-auto shrink-0"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold leading-tight tracking-tight text-brand">
                Portal Literasi
              </p>
              <p className="truncate text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                {role === "admin" ? "Dispusip Kab. Cirebon" : "Pengelola TBM"}
              </p>
            </div>
          </div>

          <p className="px-4 pb-1 pt-4 text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
            Menu Navigasi
          </p>
          <nav className="flex flex-col gap-0.5 px-2">
            {menu.map((m) => {
              const aktif = aktifUntuk(m.href);
              return (
                <Link
                  key={m.href}
                  href={m.href}
                  aria-current={aktif ? "page" : undefined}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                    aktif
                      ? "bg-brand font-semibold text-white shadow-sm"
                      : "text-muted hover:bg-brand-tint hover:text-brand"
                  }`}
                >
                  <Ikon nama={m.ikon ?? "dashboard"} className="h-[18px] w-[18px] shrink-0" />
                  <span className="truncate">{m.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-line bg-canvas/60 p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold">
            <span className="text-brand">Portal Literasi v1</span>
            <span className="inline-flex items-center gap-1 text-brand">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-brand" />
              Aktif
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-muted">
            <span>Kabupaten Cirebon</span>
            <Link href="/" className="font-semibold text-brand hover:underline">
              Lihat portal
            </Link>
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col lg:pl-64">
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-3 border-b border-line bg-card/95 px-4 backdrop-blur md:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link href={root} className="flex items-center gap-2 lg:hidden">
              <Image
                src="/logo-portal-literasi.png"
                alt=""
                width={248}
                height={131}
                className="h-8 w-auto"
              />
              <span className="text-sm font-extrabold text-brand">Portal Literasi</span>
            </Link>
            <nav className="hidden items-center gap-1.5 text-xs font-semibold text-muted lg:flex">
              <Link href="/" className="hover:text-ink">
                Beranda
              </Link>
              <span>/</span>
              <span className="text-ink">{role === "admin" ? "Admin Portal" : "Pengelola TBM"}</span>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="hidden items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-muted transition-colors hover:bg-brand-tint hover:text-brand md:inline-flex"
            >
              Lihat portal
            </Link>
            <div className="flex items-center gap-2 border-l border-line pl-2">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand text-xs font-bold text-white">
                {awal || "?"}
              </span>
              <div className="hidden min-w-0 flex-col text-left sm:flex">
                <span className="max-w-[160px] truncate text-xs font-bold leading-tight text-ink">{nama}</span>
                <span className="text-[10px] font-semibold text-muted">{kicker}</span>
                {email && (
                  <span className="hidden max-w-[160px] truncate text-[10px] text-muted xl:block">{email}</span>
                )}
              </div>
            </div>
            <form action="/auth/signout" method="post">
              <button className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-muted transition-colors hover:bg-err-tint hover:text-err">
                <Ikon nama="logout" className="h-4 w-4" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </form>
          </div>
        </header>

        <nav className="flex gap-1 overflow-x-auto border-b border-line bg-card px-3 py-2 lg:hidden">
          {menu.map((m) => {
            const aktif = aktifUntuk(m.href);
            return (
              <Link
                key={m.href}
                href={m.href}
                aria-current={aktif ? "page" : undefined}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs transition ${
                  aktif ? "bg-brand font-semibold text-white" : "text-muted hover:bg-brand-tint hover:text-brand"
                }`}
              >
                <Ikon nama={m.ikon ?? "dashboard"} className="h-4 w-4" />
                {m.label}
              </Link>
            );
          })}
        </nav>

        <main className="mx-auto w-full max-w-[1240px] flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
