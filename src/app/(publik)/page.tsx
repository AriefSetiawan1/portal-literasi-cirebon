import Link from "next/link";
import Ikon from "@/components/Ikon";
import { createClient } from "@/lib/supabase/server";
import { angka, tanggal, type Ringkasan } from "@/lib/types";

async function ringkas(): Promise<Ringkasan | null> {
  try {
    const supabase = await createClient();
    const { data } = await supabase.rpc("tkm_ringkasan");
    return (data?.[0] as Ringkasan) ?? null;
  } catch {
    return null;
  }
}

async function jumlahTb() {
  try {
    const supabase = await createClient();
    const { count } = await supabase
      .from("taman_baca")
      .select("*", { count: "exact", head: true })
      .eq("status_verifikasi", "terverifikasi")
      .eq("aktif", true);
    return count ?? 0;
  } catch {
    return 0;
  }
}

async function jumlahKecamatan() {
  try {
    const supabase = await createClient();
    const { data: kab } = await supabase
      .from("wilayah")
      .select("id")
      .eq("tipe", "kabupaten_kota")
      .eq("nama", "Kabupaten Cirebon")
      .maybeSingle();
    if (!kab) return 0;
    const { count } = await supabase
      .from("wilayah")
      .select("*", { count: "exact", head: true })
      .eq("tipe", "kecamatan")
      .eq("parent_id", kab.id);
    return count ?? 0;
  } catch {
    return 0;
  }
}

async function tampilPublik() {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("publikasi_tkm")
      .select("tampil_publik")
      .eq("id", true)
      .maybeSingle();
    return Boolean(data?.tampil_publik);
  } catch {
    return false;
  }
}

type Berita = {
  id: string;
  judul: string;
  tanggal_kegiatan: string;
  lokasi_teks: string;
  taman_baca: { nama: string } | null;
};

async function beritaTerbaru(): Promise<{ daftar: Berita[]; total: number }> {
  try {
    const supabase = await createClient();
    const { data, count } = await supabase
      .from("berita_acara")
      .select("id, judul, tanggal_kegiatan, lokasi_teks, taman_baca(nama)", { count: "exact" })
      .eq("status", "terpublikasi")
      .order("published_at", { ascending: false })
      .limit(3);
    return { daftar: (data ?? []) as unknown as Berita[], total: count ?? 0 };
  } catch {
    return { daftar: [], total: 0 };
  }
}

const LAYANAN = [
  {
    href: "/dashboard",
    ikon: "analytics",
    judul: "Dashboard TKM",
    deskripsi:
      "Pantau nilai Tingkat Kegemaran Membaca di seluruh wilayah Kabupaten Cirebon secara transparan, komprehensif, dan berkala.",
    cta: "Buka Dashboard TKM",
    aksen: "brand",
  },
  {
    href: "/survei",
    ikon: "clipboard",
    judul: "Survei TKM",
    deskripsi:
      "Sampaikan kebiasaan membaca Anda untuk mendukung perencanaan program literasi Disarpus yang tepat sasaran dan inklusif.",
    cta: "Mulai Mengisi Survei",
    aksen: "accent",
  },
  {
    href: "/peta",
    ikon: "map",
    judul: "Peta Literasi",
    deskripsi:
      "Temukan taman bacaan masyarakat, perpustakaan desa, dan sentra kegiatan literasi terdekat di desa dan kecamatan Anda.",
    cta: "Eksplorasi Peta Interaktif",
    aksen: "brand",
  },
];

export default async function Beranda() {
  const [r, tb, tampil, kecamatan, berita] = await Promise.all([
    ringkas(),
    jumlahTb(),
    tampilPublik(),
    jumlahKecamatan(),
    beritaTerbaru(),
  ]);
  const nilaiTampil = tampil && !!r && r.n > 0;

  return (
    <div className="flex w-full flex-col">
      <section className="mx-auto w-full max-w-7xl px-4 pb-8 pt-8 md:px-6 lg:px-8 lg:pb-10 lg:pt-14">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="flex flex-col gap-4 lg:col-span-7">
            <div className="inline-flex w-fit flex-wrap items-center gap-2 rounded-full bg-brand-tint px-3 py-1.5 text-brand">
              <span className="h-2 w-2 rounded-full bg-brand" />
              <span className="text-[10px] font-extrabold uppercase tracking-[0.08em]">
                Portal Literasi Daerah Resmi
              </span>
              <span className="text-line">•</span>
              <span className="text-[10px] font-semibold">Kabupaten Cirebon</span>
            </div>

            <div className="flex flex-col gap-3">
              <h1 className="text-[2rem] font-extrabold leading-[1.12] tracking-tight text-ink md:text-5xl lg:text-[3.25rem]">
                Bersama Tumbuhkan{" "}
                <span className="relative inline-block text-brand">
                  Budaya Membaca
                  <span className="absolute bottom-1 left-0 -z-10 h-2 w-full rounded bg-accent/35" />
                </span>{" "}
                di Kabupaten Cirebon
              </h1>
              <p className="max-w-2xl text-base leading-[1.8] text-muted md:text-lg">
                Lihat tingkat kegemaran membaca, isi survei, dan temukan taman baca terdekat di
                seluruh penjuru desa dan kecamatan se-Kabupaten Cirebon.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/survei"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3.5 text-sm font-bold text-white shadow-[0_10px_25px_-10px_rgba(15,94,92,0.55)] transition hover:bg-brand-dark"
              >
                <Ikon nama="clipboard" className="h-5 w-5" />
                Isi Survei TKM
              </Link>
              <Link
                href="/peta"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-brand-tint px-6 py-3.5 text-sm font-bold text-brand transition hover:bg-line"
              >
                <Ikon nama="map" className="h-5 w-5" />
                Lihat Peta Literasi
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs font-semibold text-muted">
              <div className="flex items-center gap-2">
                <Ikon nama="check" className="h-4 w-4 text-brand" />
                <span className="text-ink">{kecamatan} Kecamatan</span>
                <span>terdata di portal</span>
              </div>
              <span className="hidden text-line sm:inline">•</span>
              <div className="flex items-center gap-2">
                <Ikon nama="book" className="h-4 w-4 text-accent-dark" />
                <span className="text-ink">{tb} Taman Baca</span>
                <span>terverifikasi &amp; aktif</span>
              </div>
            </div>
          </div>

          <div className="relative lg:col-span-5">
            <div className="relative overflow-hidden rounded-2xl bg-brand-dark shadow-xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/beranda-hero.jpg"
                alt="Ilustrasi suasana Taman Bacaan Masyarakat di Kabupaten Cirebon"
                className="h-[330px] w-full object-cover object-center transition-transform duration-500 ease-out hover:scale-105 sm:h-[400px] lg:h-[440px]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent" />
              <div className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-card/90 px-3.5 py-1.5 text-brand shadow-sm backdrop-blur-md">
                <Ikon nama="book" className="h-4 w-4" />
                <span className="text-[10px] font-extrabold uppercase tracking-[0.08em]">
                  Literasi Untuk Semua
                </span>
              </div>
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3 rounded-xl bg-card/95 p-4 shadow-md backdrop-blur-md">
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-ink">Taman Baca Masyarakat (TBM)</span>
                  <span className="text-xs leading-relaxed text-muted">
                    Ruang belajar inklusif, ramah anak &amp; lansia di pelosok desa
                  </span>
                </div>
                <Link
                  href="/peta"
                  aria-label="Buka Peta Literasi"
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand text-white transition hover:bg-brand-dark"
                >
                  <Ikon nama="arrow" className="h-5 w-5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-2 md:px-6 lg:px-8">
        <h2 className="mb-4 text-xl font-bold tracking-tight text-ink md:text-2xl">
          Literasi Cirebon dalam angka
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-6">
          <div className="rounded-2xl border border-line bg-card p-6 shadow-[0_12px_40px_-18px_rgba(15,94,92,0.25)]">
            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-muted">
              TKM Hasil Survei Portal
            </p>
            <p className="mt-2 text-4xl font-extrabold tabular-nums tracking-tight text-brand md:text-5xl">
              {nilaiTampil ? angka(r!.tkm) : "—"}
            </p>
            <p className="mt-2 text-xs font-semibold text-ink">
              {nilaiTampil
                ? (r!.kategori ?? "—")
                : tampil
                  ? "Belum ada respons valid"
                  : "Belum ditampilkan"}
            </p>
            {nilaiTampil && r!.n < 30 && (
              <p className="mt-1 text-xs font-semibold text-warn">
                Sampel terbatas (belum representatif)
              </p>
            )}
          </div>
          <div className="rounded-2xl border border-line bg-card p-6 shadow-[0_12px_40px_-18px_rgba(15,94,92,0.25)]">
            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-muted">
              Indeks Perilaku Membaca
            </p>
            <p className="mt-2 text-4xl font-extrabold tabular-nums tracking-tight text-brand md:text-5xl">
              {nilaiTampil ? angka(r!.ipm) : "—"}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              {nilaiTampil
                ? "Rata-rata sub-indeks pra, saat, dan pasca membaca"
                : "Belum ditampilkan"}
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-12 md:px-6 lg:px-8 lg:py-16">
        <div className="mx-auto mb-8 flex max-w-2xl flex-col gap-1 text-center">
          <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-brand">
            Layanan Terpadu
          </span>
          <h2 className="text-2xl font-bold tracking-tight text-ink md:text-3xl">
            Akses Fitur Utama Literasi Warga
          </h2>
          <p className="text-sm leading-relaxed text-muted md:text-base">
            Pilih modul untuk menelusuri data, berpartisipasi dalam kajian membaca, atau menemukan
            pusat perpustakaan desa.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:gap-6">
          {LAYANAN.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="group flex flex-col justify-between rounded-2xl border border-line bg-card p-6 shadow-[0_4px_20px_-2px_rgba(15,94,92,0.06)] transition duration-300 hover:-translate-y-1 hover:border-brand/30 hover:shadow-[0_14px_30px_-10px_rgba(15,94,92,0.2)]"
            >
              <div className="flex flex-col gap-4">
                <div
                  className={`grid h-14 w-14 place-items-center rounded-2xl transition-transform group-hover:scale-105 ${
                    l.aksen === "accent"
                      ? "bg-accent-tint text-accent-dark"
                      : "bg-brand-tint text-brand"
                  }`}
                >
                  <Ikon nama={l.ikon} className="h-7 w-7" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <h3
                    className={`text-xl font-bold transition-colors ${
                      l.aksen === "accent"
                        ? "text-ink group-hover:text-accent-dark"
                        : "text-ink group-hover:text-brand"
                    }`}
                  >
                    {l.judul}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted">{l.deskripsi}</p>
                </div>
              </div>
              <div
                className={`flex min-h-[44px] items-center gap-2 pt-4 text-sm font-bold ${
                  l.aksen === "accent" ? "text-accent-dark" : "text-brand"
                }`}
              >
                <span>{l.cta}</span>
                <Ikon
                  nama="arrow"
                  className="h-4 w-4 transition-transform group-hover:translate-x-1"
                />
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 pb-12 md:px-6 lg:px-8 lg:pb-16">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="flex max-w-2xl flex-col gap-1">
            <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-brand">
              Dokumentasi Kegiatan
            </span>
            <h2 className="text-2xl font-bold tracking-tight text-ink md:text-3xl">
              Berita Acara Terbaru
            </h2>
            <p className="text-sm leading-relaxed text-muted md:text-base">
              Catatan kegiatan literasi yang telah dilaksanakan di taman baca dan ruang belajar
              warga Kabupaten Cirebon.
            </p>
          </div>
          <Link
            href="/berita-acara"
            className="inline-flex min-h-[44px] w-fit items-center gap-1.5 rounded-xl bg-brand-tint px-4 py-2.5 text-sm font-bold text-brand transition hover:bg-line"
          >
            <span>Lihat Semua Berita Acara{berita.total > 0 ? ` (${berita.total})` : ""}</span>
            <Ikon nama="arrow" className="h-4 w-4" />
          </Link>
        </div>

        {berita.daftar.length === 0 ? (
          <div className="rounded-2xl border border-line bg-card p-6 text-sm text-muted">
            Belum ada berita acara terpublikasi.
          </div>
        ) : (
          <div
            className={`grid grid-cols-1 gap-4 lg:gap-6 ${
              berita.daftar.length === 1
                ? "md:grid-cols-1"
                : berita.daftar.length === 2
                  ? "md:grid-cols-2"
                  : "md:grid-cols-3"
            }`}
          >
            {berita.daftar.map((b) => (
              <article
                key={b.id}
                className="flex flex-col justify-between rounded-2xl border border-line bg-card p-6 shadow-[0_4px_20px_-2px_rgba(15,94,92,0.06)] transition-shadow hover:shadow-md"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-tint px-3 py-1 text-[10px] font-bold text-brand">
                      <Ikon nama="calendar" className="h-3.5 w-3.5" />
                      Berita Acara
                    </span>
                    <span className="text-[10px] font-semibold text-muted">
                      {tanggal(b.tanggal_kegiatan)}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold leading-snug text-ink">{b.judul}</h3>
                  <div className="flex items-start gap-2 text-xs leading-relaxed text-muted">
                    <Ikon nama="map" className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                    <span>{b.taman_baca?.nama ?? b.lokasi_teks}</span>
                  </div>
                </div>
                <Link
                  href={`/berita-acara/${b.id}`}
                  className="mt-5 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-brand hover:text-brand-dark"
                >
                  <span>Lihat detail</span>
                  <Ikon nama="arrow" className="h-4 w-4" />
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}


