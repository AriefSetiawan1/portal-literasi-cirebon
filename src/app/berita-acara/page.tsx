import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { tanggal } from "@/lib/types";


type BA = {
  id: string;
  judul: string;
  tanggal_kegiatan: string;
  lokasi_teks: string;
  peserta: string | null;
  uraian: string;
  published_at: string | null;
  taman_baca: { nama: string } | null;
};

export default async function BeritaAcaraPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("berita_acara")
    .select("id, judul, tanggal_kegiatan, lokasi_teks, peserta, uraian, published_at, taman_baca(nama)")
    .eq("status", "terpublikasi")
    .order("published_at", { ascending: false })
    .limit(50);

  const daftar = (data ?? []) as unknown as BA[];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Berita Acara</h1>
      <p className="mt-1 text-sm text-slate-500">
        Dokumentasi kegiatan di taman baca: kegiatan komunitas, pelatihan, dan kunjungan dinas.
      </p>

      <div className="mt-8 space-y-3">
        {daftar.length === 0 && (
          <div className="card">
            <p className="text-sm text-slate-300">Belum ada berita acara terpublikasi.</p>
          </div>
        )}
        {daftar.map((b) => (
          <Link key={b.id} href={`/berita-acara/${b.id}`} className="card block hover:border-slate-600">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>{tanggal(b.tanggal_kegiatan)}</span>
              <span>·</span>
              <span>{b.taman_baca?.nama ?? b.lokasi_teks}</span>
            </div>
            <h2 className="mt-1.5 text-base font-semibold text-slate-100">{b.judul}</h2>
            <p className="mt-1.5 line-clamp-2 text-sm text-slate-400">{b.uraian}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
