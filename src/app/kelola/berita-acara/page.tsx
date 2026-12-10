import { createClient } from "@/lib/supabase/server";
import BeritaAcaraAdmin, { type BARow, type TBOpsi } from "@/components/BeritaAcaraAdmin";


export default async function BeritaAcaraPengelola({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; pesan?: string }>;
}) {
  const { edit, pesan } = await searchParams;
  const supabase = await createClient();

  const [{ data: daftarRaw }, { data: tautanRaw }] = await Promise.all([
    supabase
      .from("berita_acara")
      .select("id, judul, tanggal_kegiatan, lokasi_teks, peserta, uraian, status, published_at, taman_baca_id, penulis_id")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.from("pengelola_taman_baca").select("taman_baca(taman_baca_id:id, nama)"),
  ]);

  const daftar = (daftarRaw ?? []) as BARow[];
  const tamanBaca = ((tautanRaw ?? []) as unknown as { taman_baca: TBOpsi | null }[])
    .map((t) => t.taman_baca)
    .filter((t): t is TBOpsi => !!t);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Berita acara taman baca</h2>
        <p className="mt-1 text-sm text-slate-500">
          Anda hanya dapat mengelola berita acara untuk taman baca yang Anda kelola. Tidak perlu
          persetujuan admin — publikasi langsung tayang.
        </p>
      </div>
      <BeritaAcaraAdmin
        daftar={daftar}
        tamanBaca={tamanBaca}
        ke="/kelola/berita-acara"
        edit={daftar.find((b) => b.id === edit)}
        pesan={pesan}
      />
    </div>
  );
}
