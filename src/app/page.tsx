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

export default async function Beranda() {
  const [r, tb] = await Promise.all([ringkas(), jumlahTb()]);

  return (
    <div className="mx-auto max-w-6xl px-4">
      <section className="py-16 md:py-24">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">
          Kabupaten Cirebon
        </p>
        <h1 className="mt-4 text-[2rem] md:text-5xl font-extrabold tracking-tight leading-[1.15]">
          Portal Literasi
          <br />
          <span className="text-brand">Kabupaten Cirebon</span>
        </h1>
        <p className="mt-6 max-w-xl text-base md:text-lg leading-[1.8] text-slate-400">
          Satu tempat untuk melihat tingkat kegemaran membaca hasil survei, menemukan taman baca
          terdekat, dan membaca berita acara kegiatan literasi.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/survei" className="btn-primary">
            Isi Survei TKM
          </Link>
          <Link href="/dashboard" className="btn-ghost">
            Lihat Dashboard
          </Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3 pb-16">
        <div className="card">
          <p className="label">TKM Hasil Survei Portal</p>
          <p className="text-4xl font-extrabold tabular-nums text-brand">
            {r && r.n > 0 ? angka(r.tkm) : "—"}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {r && r.n > 0
              ? `${r.kategori ?? "—"} · n = ${r.n} responden valid`
              : "Belum ada respons valid"}
          </p>
        </div>
        <div className="card">
          <p className="label">Indeks Perilaku Membaca</p>
          <p className="text-4xl font-extrabold tabular-nums text-brand">
            {r && r.n > 0 ? angka(r.ipm) : "—"}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Rata-rata sub-indeks pra, saat, dan pasca membaca
          </p>
        </div>
        <div className="card">
          <p className="label">Taman Baca Terverifikasi</p>
          <p className="text-4xl font-extrabold tabular-nums text-brand">{tb}</p>
          <p className="mt-2 text-xs text-slate-500">Titik lokasi tampil di Peta Literasi</p>
        </div>
      </section>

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
            71 pertanyaan, dibagi per bagian. Tanpa akun, tanpa data pribadi. Perlu waktu sekitar
            10–15 menit.
          </p>
        </Link>
      </section>
    </div>
  );
}
