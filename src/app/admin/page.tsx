import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { angka, KATEGORI_KELAS, type Ringkasan } from "@/lib/types";
import GrafikRespons from "@/components/GrafikRespons";
import { aturPublikasi } from "./actions";


const STATUS_LABEL: Record<string, string> = {
  valid: "Valid",
  tidak_lengkap: "Tidak lengkap",
  perlu_pemeriksaan: "Perlu pemeriksaan",
  tidak_lolos_penyaring: "Tersaring",
};

export default async function AdminRingkasan({
  searchParams,
}: {
  searchParams: Promise<{ pesan?: string; galat?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();

  const [{ data: stat }, { data: ringkasRaw }, { count: pengajuanBaru }, { count: tbMenunggu }, { data: respons }, { data: kecamatan }, { data: publikasi }] =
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
      supabase
        .from("publikasi_tkm")
        .select("tampil_publik, diubah_pada")
        .eq("id", true)
        .maybeSingle(),
    ]);

  const tampil = Boolean(publikasi?.tampil_publik);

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

      {sp.galat && (
        <p className="rounded-lg border border-red-900/60 bg-red-950/30 px-3 py-2 text-sm text-red-200">
          Gagal mengubah publikasi: {sp.galat}
        </p>
      )}

      <div className="card flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="label">Publikasi nilai TKM</p>
          <p className="mt-1 text-sm text-slate-300">
            {tampil
              ? "Nilai TKM sedang ditampilkan di halaman publik."
              : "Nilai TKM belum ditampilkan ke publik."}
          </p>
          {publikasi?.diubah_pada && (
            <p className="mt-1 text-xs text-slate-500">
              Terakhir diubah{" "}
              {new Date(publikasi.diubah_pada).toLocaleString("id-ID", {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "Asia/Jakarta",
              })}
            </p>
          )}
        </div>
        <form action={aturPublikasi}>
          <input type="hidden" name="tampil" value={tampil ? "0" : "1"} />
          <button className={tampil ? "btn-danger" : "btn-primary"}>
            {tampil ? "Tarik dari publik" : "Setujui & tampilkan ke publik"}
          </button>
        </form>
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
