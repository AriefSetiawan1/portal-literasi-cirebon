import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { angka, type Ringkasan } from "@/lib/types";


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

export default async function Beranda() {
  const [r, tb, tampil] = await Promise.all([ringkas(), jumlahTb(), tampilPublik()]);
  const nilaiTampil = tampil && !!r && r.n > 0;

  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 md:px-6 lg:px-8">
      <section className="grid gap-8 rounded-xl bg-brand-dark p-6 text-white md:p-10 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
          Kabupaten Cirebon
        </p>
        <h1 className="mt-4 text-[2rem] md:text-5xl font-extrabold tracking-tight leading-[1.15]">
          Portal Literasi
          <br />
          <span className="text-white">Kabupaten Cirebon</span>
        </h1>
        <p className="mt-6 max-w-xl text-base md:text-lg leading-[1.8] text-brand-tint">
          Satu tempat untuk melihat tingkat kegemaran membaca hasil survei, menemukan taman baca
          terdekat, dan membaca berita acara kegiatan literasi.
        </p>
        </div>
        <div className="rounded-xl bg-card p-6 text-ink lg:col-span-5">
          <p className="label">Partisipasi warga</p><h2 className="text-2xl font-bold text-brand">Bagikan kebiasaan membaca Anda</h2><p className="my-4">Isi survei anonim dalam 10–15 menit, atau lihat ringkasan jawaban warga.</p>
          <div className="grid gap-3 sm:flex sm:flex-wrap">
          <Link href="/survei" className="btn btn-accent">
            Isi Survei TKM
          </Link>
          <Link href="/dashboard" className="btn btn-ghost">
            Lihat Dashboard
          </Link>
          </div>
        </div>
      </section>

      <h2 className="mb-4 mt-10 text-2xl font-bold">Literasi Cirebon dalam angka</h2>
      <section className="grid gap-4 md:grid-cols-3 pb-10">
        <div className="card">
          <p className="label">TKM Hasil Survei Portal</p>
          <p className="text-4xl font-extrabold tabular-nums text-brand">
            {nilaiTampil ? angka(r!.tkm) : "—"}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {nilaiTampil
              ? `${r!.kategori ?? "—"}`
              : tampil
                ? r
                  ? "Belum ada respons valid"
                  : "Data belum tersedia"
                : "Belum ditampilkan"}
          </p>
          {nilaiTampil && r!.n < 30 && (
            <p className="mt-2 text-sm">Sampel terbatas (belum representatif)</p>
          )}
        </div>
        <div className="card">
          <p className="label">Indeks Perilaku Membaca</p>
          <p className="text-4xl font-extrabold tabular-nums text-brand">
            {nilaiTampil ? angka(r!.ipm) : "—"}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {nilaiTampil
              ? "Rata-rata sub-indeks pra, saat, dan pasca membaca"
              : "Belum ditampilkan"}
          </p>
        </div>
        <div className="card">
          <p className="label">Taman Baca Terverifikasi</p>
          <p className="text-4xl font-extrabold tabular-nums text-brand">{tb}</p>
          <p className="mt-2 text-xs text-slate-500">Titik lokasi tampil di Peta Literasi</p>
        </div>
      </section>

      <h2 className="mb-4 text-2xl font-bold">Jelajahi layanan literasi</h2>
      <section className="grid gap-4 md:grid-cols-2 pb-20">
        <Link href="/dashboard" className="card transition group hover:border-brand/40 hover:shadow-[0_10px_25px_-4px_rgba(15,94,92,0.12),0_4px_6px_-2px_rgba(15,94,92,0.04)]">
          <h2 className="text-base font-semibold group-hover:text-brand">Dashboard TKM</h2>
          <p className="mt-2 text-sm text-slate-400 leading-relaxed">
            Nilai TKM, sub-indeks perilaku membaca, dan sebaran per kecamatan. Bisa difilter
            berdasarkan wilayah, usia, jenis kelamin, pendidikan, dan pekerjaan.
          </p>
        </Link>
        <Link href="/peta" className="card transition group hover:border-brand/40 hover:shadow-[0_10px_25px_-4px_rgba(15,94,92,0.12),0_4px_6px_-2px_rgba(15,94,92,0.04)]">
          <h2 className="text-base font-semibold group-hover:text-brand">Peta Literasi</h2>
          <p className="mt-2 text-sm text-slate-400 leading-relaxed">
            Titik lokasi taman baca yang sudah terverifikasi, beserta kegiatan literasi dan berita
            acara terkait.
          </p>
        </Link>
        <Link href="/berita-acara" className="card transition group hover:border-brand/40 hover:shadow-[0_10px_25px_-4px_rgba(15,94,92,0.12),0_4px_6px_-2px_rgba(15,94,92,0.04)]">
          <h2 className="text-base font-semibold group-hover:text-brand">Berita Acara</h2>
          <p className="mt-2 text-sm text-slate-400 leading-relaxed">
            Dokumentasi kegiatan di taman baca: komunitas, pelatihan, dan kunjungan dinas.
          </p>
        </Link>
        <Link href="/survei" className="card transition group hover:border-brand/40 hover:shadow-[0_10px_25px_-4px_rgba(15,94,92,0.12),0_4px_6px_-2px_rgba(15,94,92,0.04)]">
          <h2 className="text-base font-semibold group-hover:text-brand">Survei TKM</h2>
          <p className="mt-2 text-sm text-slate-400 leading-relaxed">
            Enam bagian pertanyaan. Tanpa akun, tanpa data pribadi. Perlu waktu sekitar
            10–15 menit.
          </p>
        </Link>
      </section>
    </div>
  );
}
