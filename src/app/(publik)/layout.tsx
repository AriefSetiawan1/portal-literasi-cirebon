import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import NavPublik from "@/components/NavPublik";
import { createClient } from "@/lib/supabase/server";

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
          <Link
            href={area}
            className="inline-flex min-h-[40px] items-center rounded-lg bg-brand-tint px-4 py-2 text-sm font-bold text-brand transition hover:bg-line"
          >
            Dashboard
          </Link>
          <form action="/auth/signout" method="post">
            <button className="px-1 text-xs font-semibold text-muted hover:text-brand">Keluar</button>
          </form>
        </>
      ) : (
        <Link
          href="/login"
          className="inline-flex min-h-[40px] items-center rounded-lg bg-brand px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-brand-dark"
        >
          Masuk
        </Link>
      )}
    </div>
  );
}

export default function PublikLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line/80 bg-canvas/90 shadow-[0_1px_8px_rgba(15,94,92,0.05)] backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 md:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4 md:h-20">
            <Link href="/" className="flex shrink-0 items-center gap-2.5">
              <Image
                src="/logo-portal-literasi.png"
                alt=""
                width={248}
                height={131}
                priority
                className="h-9 w-auto"
              />
              <span className="flex flex-col">
                <span className="text-[1.0625rem] font-extrabold leading-none tracking-[-0.01em] text-brand">
                  Portal Literasi
                </span>
                <span className="mt-1 text-[10px] font-bold uppercase leading-none tracking-[0.1em] text-muted">
                  Kab. Cirebon • Disarpus
                </span>
              </span>
            </Link>

            <NavPublik />

            <Suspense
              fallback={
                <Link
                  href="/login"
                  className="inline-flex min-h-[40px] items-center rounded-lg bg-brand px-4 py-2 text-sm font-bold text-white"
                >
                  Masuk
                </Link>
              }
            >
              <SesiNav />
            </Suspense>
          </div>
        </div>
        <NavPublik mobile />
      </header>

      <main className="flex-1">{children}</main>

      <footer className="mt-12 border-t border-line bg-card">
        <div className="mx-auto flex max-w-7xl flex-col gap-1.5 px-4 py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between md:px-6 lg:px-8">
          <p className="font-semibold text-ink">
            © 2026 Portal Literasi · Dinas Perpustakaan dan Kearsipan Kabupaten Cirebon
          </p>
          <p className="max-w-xl leading-relaxed">
            Nilai TKM pada portal ini adalah hasil survei Portal Literasi Kabupaten Cirebon, bukan
            angka resmi Perpusnas.
          </p>
        </div>
      </footer>
    </>
  );
}
