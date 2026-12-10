import { createClient } from "@/lib/supabase/server";
import BeritaAcaraAdmin, { type BARow, type TBOpsi } from "@/components/BeritaAcaraAdmin";


export default async function AdminBeritaAcara({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; pesan?: string }>;
}) {
  const { edit, pesan } = await searchParams;
  const supabase = await createClient();

  const [{ data: daftarRaw }, { data: tbRaw }] = await Promise.all([
    supabase
      .from("berita_acara")
      .select("id, judul, tanggal_kegiatan, lokasi_teks, peserta, uraian, status, published_at, taman_baca_id, penulis_id")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.from("taman_baca").select("id, nama").order("nama"),
  ]);

  const daftar = (daftarRaw ?? []) as BARow[];
  const tamanBaca = (tbRaw ?? []) as TBOpsi[];

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Berita acara</h2>
        <p className="mt-1 text-sm text-slate-500">
          Admin dapat mengelola berita acara seluruh taman baca, termasuk hasil kunjungan dinas.
          Berita acara tidak melewati proses persetujuan.
        </p>
      </div>
      <BeritaAcaraAdmin
        daftar={daftar}
        tamanBaca={tamanBaca}
        ke="/admin/berita-acara"
        edit={daftar.find((b) => b.id === edit)}
        pesan={pesan}
      />
    </div>
  );
}
