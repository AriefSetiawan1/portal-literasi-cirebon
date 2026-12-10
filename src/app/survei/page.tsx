import SurveiForm from "./SurveiForm";
import { createClient } from "@/lib/supabase/server";
import type { Pertanyaan, Wilayah } from "@/lib/types";


export default async function SurveiPage() {
  const supabase = await createClient();

  const { data: instrumen } = await supabase
    .from("instrumen")
    .select("id, nama, periode_survei(nama, tahun, status)")
    .eq("aktif", true)
    .order("versi", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!instrumen) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="text-2xl font-semibold">Survei TKM</h1>
        <div className="card mt-6">
          <p className="text-sm text-slate-300">Belum ada periode survei yang aktif.</p>
        </div>
      </div>
    );
  }

  const [{ data: pertanyaan }, { data: wilayah }] = await Promise.all([
    supabase
      .from("pertanyaan")
      .select("id, kode_soal, nomor_tampil, teks, tipe, peran, dimensi, wajib, urutan, opsi_jawaban(id, label, skor, urutan)")
      .eq("instrumen_id", instrumen.id)
      .order("urutan"),
    supabase.from("wilayah").select("id, nama, parent_id, tipe").order("nama"),
  ]);

  const daftar = ((pertanyaan ?? []) as unknown as Pertanyaan[]).map((p) => ({
    ...p,
    opsi_jawaban: [...(p.opsi_jawaban ?? [])].sort((a, b) => a.urutan - b.urutan),
  }));

  const wilayahList = (wilayah ?? []) as (Wilayah & { tipe: string })[];

  return (
    <SurveiForm
      instrumenId={instrumen.id}
      namaPeriode={
        (instrumen.periode_survei as unknown as { nama: string } | null)?.nama ?? "Survei TKM"
      }
      pertanyaan={daftar}
      kecamatan={wilayahList.filter((w) => w.tipe === "kecamatan")}
      kabupaten={wilayahList.filter((w) => w.tipe === "kabupaten_kota")}
    />
  );
}
