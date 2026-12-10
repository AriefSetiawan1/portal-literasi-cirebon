import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { angka } from "@/lib/types";


type Baris = {
  skor_mentah: number | null;
  skor_final: number | null;
  pertanyaan: { kode_soal: string; nomor_tampil: number; teks: string; dimensi: string | null; peran: string } | null;
  opsi_jawaban: { label: string } | null;
};

export default async function DetailRespons({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: respons } = await supabase
    .from("respons_survei")
    .select("id, status, created_at, demografi, lolos_penyaring, hasil_skor(tkm_individu, nilai_pra, nilai_saat, nilai_pasca, ipm, kategori)")
    .eq("id", id)
    .maybeSingle();

  if (!respons) notFound();

  const { data: jawaban } = await supabase
    .from("jawaban_respons")
    .select("skor_mentah, skor_final, pertanyaan(kode_soal, nomor_tampil, teks, dimensi, peran), opsi_jawaban(label)")
    .eq("respons_id", id);

  const h = (Array.isArray(respons.hasil_skor) ? respons.hasil_skor[0] : respons.hasil_skor) as
    | { tkm_individu: number; nilai_pra: number | null; nilai_saat: number | null; nilai_pasca: number | null; ipm: number | null; kategori: string }
    | null;

  const rows = ((jawaban ?? []) as unknown as Baris[]).sort(
    (a, b) => (a.pertanyaan?.nomor_tampil ?? 0) - (b.pertanyaan?.nomor_tampil ?? 0),
  );
  const demografi = (respons.demografi ?? {}) as Record<string, string>;

  return (
    <div className="space-y-5">
      <Link href="/admin/respons" className="text-xs text-slate-500 hover:text-slate-300">
        ← Data survei
      </Link>

      <div className="card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500">Respons</p>
            <p className="font-mono text-xs text-slate-400">{respons.id}</p>
          </div>
          <div className="text-right text-xs text-slate-500">
            {new Date(respons.created_at).toLocaleString("id-ID")}
            <br />
            status: {respons.status}
          </div>
        </div>

        {h ? (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["TKM", h.tkm_individu],
              ["Pra", h.nilai_pra],
              ["Saat", h.nilai_saat],
              ["Pasca", h.nilai_pasca],
            ].map(([label, v]) => (
              <div key={String(label)}>
                <p className="text-[11px] uppercase tracking-wide text-slate-600">{label}</p>
                <p className="tabular-nums text-slate-200">{angka(v as number | null)}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-500">
            Tidak ada hasil skor — respons tersaring di pertanyaan penyaring.
          </p>
        )}
      </div>

      <div className="card">
        <h2 className="text-sm font-semibold">Metadata demografi</h2>
        <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          {Object.entries(demografi).length === 0 && (
            <p className="text-slate-500">Tidak ada metadata.</p>
          )}
          {Object.entries(demografi).map(([k, v]) => (
            <div key={k}>
              <dt className="text-[11px] uppercase tracking-wide text-slate-600">{k}</dt>
              <dd className="text-slate-300">{v}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="card overflow-x-auto">
        <h2 className="text-sm font-semibold">Jawaban</h2>
        <table className="mt-3 w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-slate-600">
              <th className="pb-2 pr-3">Soal</th>
              <th className="pb-2 pr-3">Jawaban</th>
              <th className="pb-2 pr-3">Mentah</th>
              <th className="pb-2">Final</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {rows.map((r, i) => (
              <tr key={i}>
                <td className="py-1.5 pr-3 text-xs text-slate-400">
                  <span className="text-slate-600">{r.pertanyaan?.kode_soal}</span>{" "}
                  {r.pertanyaan?.teks}
                </td>
                <td className="py-1.5 pr-3 text-xs text-slate-300">{r.opsi_jawaban?.label ?? "—"}</td>
                <td className="py-1.5 pr-3 text-xs tabular-nums text-slate-500">{r.skor_mentah ?? "—"}</td>
                <td className="py-1.5 text-xs tabular-nums text-slate-300">
                  {r.skor_final ?? "—"}
                  {r.skor_mentah !== null && r.skor_final !== null && r.skor_mentah !== r.skor_final && (
                    <span className="ml-1 text-[10px] text-amber-400">dibalik</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
