import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { angka, KATEGORI_KELAS, type Ringkasan } from "@/lib/types";
import GrafikRespons from "@/components/GrafikRespons";


const STATUS_LABEL: Record<string, string> = {
  valid: "Valid",
  tidak_lengkap: "Tidak lengkap",
  perlu_pemeriksaan: "Perlu pemeriksaan",
  tidak_lolos_penyaring: "Tersaring",
};

export default async function AdminRingkasan() {
  const supabase = await createClient();

  const [{ data: stat }, { data: ringkasRaw }, { count: pengajuanBaru }, { count: tbMenunggu }, { data: respons }, { data: kecamatan }] =
    await Promise.all([
      supabase.rpc("statistik_survei", { p_periode: null }),
      supabase.rpc("tkm_ringkasan"),
      supabase
        .from("pengajuan")
        .select("*", { count: "exact", head: true })
        .eq("status", "menunggu"),
      supabase
        .from("taman_baca")
        .select("*", { count: "exact", head: true })
        .eq("status_verifikasi", "menunggu"),
      supabase.from("respons_survei").select("wilayah_id, demografi").eq("status", "valid"),
      supabase.from("wilayah").select("id, nama").eq("tipe", "kecamatan").order("nama"),
    ]);

  const r = (ringkasRaw?.[0] as Ringkasan) ?? null;
  const perStatus = (stat ?? []) as { status: string; jumlah: number }[];
  const total = perStatus.reduce((a, b) => a + Number(b.jumlah), 0);
  const tersaring = Number(perStatus.find((s) => s.status === "tidak_lolos_penyaring")?.jumlah ?? 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card">
          <p className="label">Total respons</p>
          <p className="text-3xl font-semibold tabular-nums">{total}</p>
        </div>
        <div className="card">
          <p className="label">Tersaring penyaring</p>
          <p className="text-3xl font-semibold tabular-nums">{tersaring}</p>
          <p className="mt-1 text-xs text-slate-500">Tidak masuk perhitungan skor</p>
        </div>
        <div className="card">
          <p className="label">Pengajuan menunggu</p>
          <p className="text-3xl font-semibold tabular-nums">{pengajuanBaru ?? 0}</p>
          <Link href="/admin/pengajuan" className="mt-1 inline-block text-xs text-indigo-400">
            Periksa →
          </Link>
        </div>
        <div className="card">
          <p className="label">Taman baca menunggu verifikasi</p>
          <p className="text-3xl font-semibold tabular-nums">{tbMenunggu ?? 0}</p>
          <Link href="/admin/taman-baca" className="mt-1 inline-block text-xs text-indigo-400">
            Kelola →
          </Link>
        </div>
      </div>

      <GrafikRespons
        rows={(respons ?? []) as { wilayah_id: string | null; demografi: Record<string, string> | null }[]}
        kecamatan={(kecamatan ?? []) as { id: string; nama: string }[]}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card">
          <h2 className="text-sm font-semibold">Nilai TKM internal</h2>
          {r && r.n > 0 ? (
            <>
              <div className="mt-3 flex items-baseline gap-3">
                <p className="text-4xl font-semibold tabular-nums">{angka(r.tkm)}</p>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs ring-1 ${
                    KATEGORI_KELAS[r.kategori ?? ""] ?? "ring-slate-700 text-slate-300"
                  }`}
                >
                  {r.kategori ?? "—"}
                </span>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
                <div>
                  <dt className="text-xs text-slate-500">Pra</dt>
                  <dd className="tabular-nums">{angka(r.nilai_pra)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Saat</dt>
                  <dd className="tabular-nums">{angka(r.nilai_saat)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Pasca</dt>
                  <dd className="tabular-nums">{angka(r.nilai_pasca)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">IPM</dt>
                  <dd className="tabular-nums">{angka(r.ipm)}</dd>
                </div>
              </dl>
              <p className="mt-3 text-xs text-slate-500">n = {r.n} respons valid</p>
              {r.label && <p className="mt-1 text-xs text-amber-300">{r.label}</p>}
            </>
          ) : (
            <p className="mt-3 text-sm text-slate-500">Belum ada respons valid.</p>
          )}
        </div>

        <div className="card">
          <h2 className="text-sm font-semibold">Respons per status</h2>
          <ul className="mt-3 divide-y divide-slate-800 text-sm">
            {perStatus.length === 0 && <li className="py-2 text-slate-500">Belum ada data.</li>}
            {perStatus.map((s) => (
              <li key={s.status} className="flex items-center justify-between py-2">
                <span className="text-slate-300">{STATUS_LABEL[s.status] ?? s.status}</span>
                <span className="tabular-nums text-slate-400">{s.jumlah}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-slate-600">
            Detail jawaban individu hanya di menu Data survei, bukan di dashboard.
          </p>
        </div>
      </div>
    </div>
  );
}
