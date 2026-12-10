import Link from "next/link";
import { wajibPengelola } from "@/lib/auth";


const MENU = [
  { href: "/kelola", label: "Ringkasan" },
  { href: "/kelola/pengajuan", label: "Ajukan data" },
  { href: "/kelola/berita-acara", label: "Berita acara" },
];

export default async function KelolaLayout({ children }: { children: React.ReactNode }) {
  const { profil } = await wajibPengelola();

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-indigo-400">Panel Pengelola</p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight">Taman Baca</h1>
        </div>
        <p className="text-xs text-slate-500">Masuk sebagai {profil.nama}</p>
      </div>

      <nav className="mt-5 flex gap-1 overflow-x-auto border-b border-slate-800 pb-px">
        {MENU.map((m) => (
          <Link
            key={m.href}
            href={m.href}
            className="whitespace-nowrap rounded-t-md px-3 py-2 text-sm text-slate-400 hover:bg-brand-tint hover:text-brand"
          >
            {m.label}
          </Link>
        ))}
      </nav>

      <div className="mt-6">{children}</div>
    </div>
  );
}
