"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type MenuItem = { href: string; label: string };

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
  const awal = nama
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 md:px-6 lg:grid-cols-[248px_minmax(0,1fr)] lg:px-8">
      <aside className="card h-fit p-3 lg:sticky lg:top-20">
        <div className="flex items-center gap-2.5 px-2 pb-3">
          <span className="grid h-8 w-8 place-items-center rounded-md bg-brand text-[11px] font-bold text-white">
            {role === "admin" ? "AD" : "PG"}
          </span>
          <div className="leading-tight">
            <p className="text-sm font-bold tracking-tight text-ink">LENTERA</p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
              {kicker}
            </p>
          </div>
        </div>

        <nav className="flex gap-1 overflow-x-auto pb-1 lg:grid lg:gap-0.5 lg:overflow-visible lg:pb-0">
          {menu.map((m) => {
            const aktif = m.href === `/${role === "admin" ? "admin" : "kelola"}`
              ? path === m.href
              : path.startsWith(m.href);
            return (
              <Link
                key={m.href}
                href={m.href}
                aria-current={aktif ? "page" : undefined}
                className={`whitespace-nowrap rounded-md px-3 py-2 text-sm transition ${
                  aktif
                    ? "bg-brand font-semibold text-white"
                    : "text-slate-400 hover:bg-brand-tint hover:text-brand"
                }`}
              >
                {m.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-3 border-t border-line px-2 pt-3">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-tint text-xs font-bold text-brand">
              {awal || "?"}
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-semibold text-ink">{nama}</p>
              {email && <p className="truncate text-[11px] text-muted">{email}</p>}
            </div>
          </div>
          <div className="mt-2 flex items-center gap-3 text-xs">
            <Link href="/" className="font-semibold text-brand hover:underline">
              Lihat portal
            </Link>
            <form action="/auth/signout" method="post">
              <button className="text-muted hover:text-err">Keluar</button>
            </form>
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
              Dashboard {role === "admin" ? "Admin" : "Pengelola"}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink">
              {role === "admin" ? "Dispusip Kabupaten Cirebon" : "Taman Baca Anda"}
            </h1>
          </div>
          <span className="badge border border-line bg-card text-muted">
            TKM Hasil Survei Portal
          </span>
        </div>
        {children}
      </div>
    </div>
  );
}
