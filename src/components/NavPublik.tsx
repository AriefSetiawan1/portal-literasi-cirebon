"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/", label: "Beranda" },
  { href: "/dashboard", label: "Dashboard TKM" },
  { href: "/survei", label: "Survei TKM" },
  { href: "/peta", label: "Peta Literasi" },
  { href: "/berita-acara", label: "Berita Acara" },
];

export default function NavPublik({ mobile = false }: { mobile?: boolean }) {
  const pathname = usePathname();

  return (
    <nav
      className={
        mobile
          ? "flex gap-1 overflow-x-auto px-3 pb-2 md:hidden"
          : "hidden items-center gap-1 md:flex"
      }
    >
      {NAV.map((n) => {
        const aktif = n.href === "/" ? pathname === "/" : pathname.startsWith(n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={aktif ? "page" : undefined}
            className={
              mobile
                ? `whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    aktif ? "bg-brand text-white" : "text-muted hover:bg-brand-tint hover:text-brand"
                  }`
                : `rounded-lg px-3 py-2 text-sm font-semibold transition ${
                    aktif
                      ? "bg-brand text-white"
                      : "text-muted hover:bg-brand-tint hover:text-brand"
                  }`
            }
          >
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
}
