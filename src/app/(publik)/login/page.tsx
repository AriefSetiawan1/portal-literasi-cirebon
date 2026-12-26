import Image from "next/image";
import Link from "next/link";
import FormLogin from "./FormLogin";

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

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; pesan?: string }>;
}) {
  const { next, pesan } = await searchParams;
  const pesanAwal = pesan === "nonaktif" ? "Akun Anda dinonaktifkan admin Disarpus." : null;

  return (
    <div className="relative flex min-h-[calc(100vh-3.5rem)] items-center overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-70">
        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-brand-tint blur-3xl" />
        <div className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-accent-tint blur-3xl" />
        <div className="absolute left-1/2 top-1/2 h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-canvas blur-[100px]" />
      </div>

      <div className="relative mx-auto flex w-full max-w-lg flex-col gap-5 px-4 py-10 sm:py-14">
        <div className="rounded-2xl border border-line bg-card p-6 shadow-[0_12px_40px_-6px_rgba(15,94,92,0.12)] sm:p-10">
          <div className="flex flex-col items-center gap-3 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-tint px-3 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-brand">
              <Ikon className="h-3.5 w-3.5">
                <rect x="5" y="11" width="14" height="9" rx="2" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </Ikon>
              Akses Khusus Pegawai &amp; Pengelola TBM
            </span>

            <div className="mt-1 flex items-center gap-2.5">
              <Image
                src="/logo-portal-literasi.png"
                alt=""
                width={248}
                height={131}
                priority
                className="h-10 w-auto"
              />
              <span className="flex flex-col text-left">
                <span className="text-lg font-extrabold leading-tight tracking-[-0.01em] text-brand">
                  Portal Literasi
                </span>
                <span className="text-[11px] font-bold uppercase leading-none tracking-[0.08em] text-muted">
                  Kabupaten Cirebon
                </span>
              </span>
            </div>

            <div className="mt-2 space-y-1">
              <h1 className="text-2xl font-bold tracking-tight text-ink">Masuk ke Portal</h1>
              <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted">
                Portal khusus pengelolaan data literasi, verifikasi TBM, dan instrumen TKM
                Kabupaten Cirebon.
              </p>
            </div>
          </div>

          <FormLogin next={next ?? ""} pesanAwal={pesanAwal} />

          <div className="mt-6 flex items-start gap-3 rounded-xl border border-line bg-brand-tint/40 p-4">
            <span className="mt-0.5 shrink-0 text-accent-dark">
              <Ikon className="h-5 w-5">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 11v5" />
                <path d="M12 7.5h.01" />
              </Ikon>
            </span>
            <div className="text-left">
              <p className="text-xs font-semibold text-ink">Pemberitahuan Publik</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Halaman ini khusus untuk administrator Disarpus dan pengelola Taman Bacaan
                Masyarakat (TBM) terdaftar. Publik dan warga umum dapat mengisi survei atau
                mengakses data publik tanpa perlu login.
              </p>
            </div>
          </div>

          <div className="mt-5 text-center">
            <p className="text-sm text-muted">
              Butuh akses pengelola TBM?{" "}
              <a
                href="https://www.instagram.com/disarpuscrb/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-brand hover:underline"
              >
                Hubungi Sekretariat Disarpus.
              </a>
            </p>
          </div>
        </div>

        <div className="flex justify-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-muted transition-colors hover:bg-brand-tint hover:text-brand"
          >
            <Ikon className="h-4 w-4">
              <path d="M19 12H5" />
              <path d="m11 18-6-6 6-6" />
            </Ikon>
            Kembali ke Beranda Literasi
          </Link>
        </div>
      </div>
    </div>
  );
}
