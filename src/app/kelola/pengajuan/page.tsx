import { createClient } from "@/lib/supabase/server";
import { profilSaya } from "@/lib/auth";
import { ajukanData } from "./actions";


const WARNA: Record<string, string> = {
  menunggu: "bg-amber-950/60 text-amber-300 ring-amber-900",
  disetujui: "bg-emerald-950/60 text-emerald-300 ring-emerald-900",
  perlu_revisi: "bg-sky-950/60 text-sky-300 ring-sky-900",
  ditolak: "bg-red-950/60 text-red-300 ring-red-900",
};

export default async function PengajuanPengelola({
  searchParams,
}: {
  searchParams: Promise<{ pesan?: string }>;
}) {
  const { pesan } = await searchParams;
  const sesi = await profilSaya();
  const supabase = await createClient();

  const [{ data: tbRaw }, { data: pengajuanRaw }, { data: tautanRaw }, { data: kecRaw }] =
    await Promise.all([
      supabase.from("taman_baca").select("id, nama").order("nama"),
      supabase
        .from("pengajuan")
        .select("id, tipe, status, payload, catatan_admin, created_at")
        .order("created_at", { ascending: false })
        .limit(50),
      supabase.from("pengelola_taman_baca").select("taman_baca_id").eq("user_id", sesi?.userId ?? ""),
      supabase.from("wilayah").select("id, nama").eq("tipe", "kecamatan").order("nama"),
    ]);

  const semuaTb = (tbRaw ?? []) as { id: string; nama: string }[];
  const idMilik = new Set((tautanRaw ?? []).map((t) => t.taman_baca_id));
  const tbMilik = semuaTb.filter((t) => idMilik.has(t.id));
  const kecamatan = (kecRaw ?? []) as { id: string; nama: string }[];
  const pengajuan = (pengajuanRaw ?? []) as {
    id: string;
    tipe: string;
    status: string;
    payload: Record<string, unknown>;
    catatan_admin: string | null;
    created_at: string;
  }[];

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold">Ajukan data</h2>
        <p className="mt-1 text-sm text-slate-500">
          Perubahan data taman baca dan kegiatan wajib diverifikasi admin sebelum terbit.
        </p>
      </div>

      {pesan && (
        <p className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-300">
          {pesan}
        </p>
      )}

      <form action={ajukanData} className="card grid gap-3 sm:grid-cols-2">
        <h3 className="text-sm font-semibold sm:col-span-2">Pengajuan baru</h3>

        <div>
          <label className="label" htmlFor="tipe">
            Jenis data
          </label>
          <select id="tipe" name="tipe" className="input" defaultValue="taman_baca">
            <option value="taman_baca">Taman baca</option>
            <option value="kegiatan">Kegiatan literasi</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="target_id">
            Ubah data yang sudah ada (opsional)
          </label>
          <select id="target_id" name="target_id" className="input">
            <option value="">Data baru</option>
            {tbMilik.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nama}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="label" htmlFor="nama">
            Nama
          </label>
          <input id="nama" name="nama" className="input" required />
        </div>
        <div>
          <label className="label" htmlFor="kecamatan_id">
            Kecamatan
          </label>
          <select id="kecamatan_id" name="kecamatan_id" className="input">
            <option value="">—</option>
            {kecamatan.map((k) => (
              <option key={k.id} value={k.id}>
                {k.nama}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="alamat">
            Alamat
          </label>
          <input id="alamat" name="alamat" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="lat">
            Latitude
          </label>
          <input id="lat" name="lat" type="number" step="0.000001" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="lng">
            Longitude
          </label>
          <input id="lng" name="lng" type="number" step="0.000001" className="input" />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="deskripsi">
            Deskripsi
          </label>
          <textarea id="deskripsi" name="deskripsi" rows={3} className="input" />
        </div>
        <div className="flex items-end">
          <button className="btn-primary">Kirim pengajuan</button>
        </div>
      </form>

      <div className="card">
        <h3 className="text-sm font-semibold">Status pengajuan</h3>
        <ul className="mt-3 divide-y divide-slate-800">
          {pengajuan.length === 0 && <li className="py-2 text-sm text-slate-500">Belum ada pengajuan.</li>}
          {pengajuan.map((p) => (
            <li key={p.id} className="py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded px-2 py-0.5 text-[10px] uppercase ring-1 ${WARNA[p.status]}`}>
                  {p.status.replace("_", " ")}
                </span>
                <span className="text-sm text-slate-200">
                  {String(p.payload?.nama ?? "(tanpa nama)")}
                </span>
                <span className="text-xs text-slate-600">
                  {p.tipe === "taman_baca" ? "taman baca" : "kegiatan"} ·{" "}
                  {new Date(p.created_at).toLocaleDateString("id-ID", { dateStyle: "medium" })}
                </span>
              </div>
              {p.catatan_admin && (
                <p className="mt-1 text-xs text-slate-400">Catatan admin: {p.catatan_admin}</p>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
