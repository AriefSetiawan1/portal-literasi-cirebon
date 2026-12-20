"use client";

import { useActionState, useState } from "react";
import { masuk } from "./actions";

function Ikon({ children, className = "h-4 w-4" }: { children: React.ReactNode; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export default function FormLogin({ next, pesanAwal }: { next: string; pesanAwal?: string | null }) {
  const [pesan, aksi, pending] = useActionState(masuk, pesanAwal ?? null);
  const [tampilSandi, setTampilSandi] = useState(false);

  return (
    <form action={aksi} className="mt-6 flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />

      <div>
        <label htmlFor="email" className="mb-1.5 block text-xs font-semibold text-ink">
          Email
        </label>
        <div className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
            <Ikon className="h-5 w-5">
              <rect x="3.5" y="5" width="17" height="14" rx="2" />
              <path d="m4 7 8 6 8-6" />
            </Ikon>
          </span>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            placeholder="contoh: admin@cirebonkab.go.id"
            className="input !pl-10"
            required
          />
        </div>
      </div>

      <div>
        <label htmlFor="password" className="mb-1.5 block text-xs font-semibold text-ink">
          Kata Sandi
        </label>
        <div className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
            <Ikon className="h-5 w-5">
              <rect x="5" y="11" width="14" height="9" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </Ikon>
          </span>
          <input
            id="password"
            name="password"
            type={tampilSandi ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Masukkan kata sandi terdaftar"
            className="input !pl-10 !pr-11"
            required
          />
          <button
            type="button"
            onClick={() => setTampilSandi((v) => !v)}
            aria-label={tampilSandi ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted transition-colors hover:text-brand"
          >
            {tampilSandi ? (
              <Ikon className="h-5 w-5">
                <path d="M3 3l18 18" />
                <path d="M10.6 5.2A10.7 10.7 0 0 1 12 5c5 0 9 4.5 10 7a12.7 12.7 0 0 1-3.2 4.2" />
                <path d="M6.2 6.7A12.4 12.4 0 0 0 2 12c1 2.5 5 7 10 7 1.6 0 3-.4 4.3-1" />
                <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
              </Ikon>
            ) : (
              <Ikon className="h-5 w-5">
                <path d="M2 12c1-2.5 5-7 10-7s9 4.5 10 7c-1 2.5-5 7-10 7S3 14.5 2 12Z" />
                <circle cx="12" cy="12" r="3" />
              </Ikon>
            )}
          </button>
        </div>
      </div>

      {pesan && <p className="banner banner-err text-xs">{pesan}</p>}

      <button className="btn-primary mt-1 w-full !h-11" disabled={pending}>
        {pending ? (
          <>
            <Ikon className="h-4 w-4 animate-spin">
              <path d="M21 12a9 9 0 1 1-6.2-8.6" />
            </Ikon>
            Memeriksa akses…
          </>
        ) : (
          <>
            <Ikon className="h-4 w-4">
              <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
              <path d="M10 17l5-5-5-5" />
              <path d="M15 12H3" />
            </Ikon>
            Masuk ke Dashboard
          </>
        )}
      </button>
    </form>
  );
}
