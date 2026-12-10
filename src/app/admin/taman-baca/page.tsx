import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { simpanTB, verifikasiTB } from "./actions";


type TB = {
  id: string;
  nama: string;
  alamat: string | null;
  kecamatan_id: string | null;
  lat: number | null;
  lng: number | null;
  deskripsi: string | null;
  status_verifikasi: string;
  aktif: boolean;
};

export default async function TamanBacaPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; pesan?: string }>;
}) {
  const { edit, pesan } = await searchParams;
  const supabase = await createClient();

  const [{ data: tbRaw }, { data: wilayahRaw }] = await Promise.all([
    supabase
      .from("taman_baca")
      .select("id, nama, alamat, kecamatan_id, lat, lng, deskripsi, status_verifikasi, aktif")
      .order("nama")
      .limit(200),
    supabase.from("wilayah").select("id, nama, parent_id, tipe").eq("tipe", "kecamatan").order("nama"),
  ]);

  const daftar = (tbRaw ?? []) as TB[];
  const kecamatan = (wilayahRaw ?? []) as { id: string; nama: string }[];
  const sedang = daftar.find((t) => t.id === edit);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Taman baca</h2>
        <p className="mt-1 text-sm text-slate-500">
          Hanya data berstatus terverifikasi dan punya koordinat yang tampil di peta publik.
        </p>
      </div>

      {pesan && (
        <p className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-300">
          {pesan}
        </p>
      )}

      <form action={simpanTB} className="card grid gap-3 sm:grid-cols-2">
        <h3 className="text-sm font-semibold sm:col-span-2">
          {sedang ? "Ubah taman baca" : "Tambah taman baca"}
        </h3>
        {sedang && <input type="hidden" name="id" value={sedang.id} />}

        <div>
          <label className="label" htmlFor="nama">
            Nama
          </label>
          <input id="nama" name="nama" className="input" defaultValue={sedang?.nama} required />
        </div>
        <div>
          <label className="label" htmlFor="kecamatan_id">
            Kecamatan
          </label>
          <select
            id="kecamatan_id"
            name="kecamatan_id"
            className="input"
            defaultValue={sedang?.kecamatan_id ?? ""}
          >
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
          <input id="alamat" name="alamat" className="input" defaultValue={sedang?.alamat ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="lat">
            Latitude
          </label>
          <input
            id="lat"
            name="lat"
            type="number"
            step="0.000001"
            className="input"
            defaultValue={sedang?.lat ?? ""}
            placeholder="-6.732000"
          />
        </div>
        <div>
          <label className="label" htmlFor="lng">
            Longitude
          </label>
          <input
            id="lng"
            name="lng"
            type="number"
            step="0.000001"
            className="input"
            defaultValue={sedang?.lng ?? ""}
            placeholder="108.552300"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="deskripsi">
            Deskripsi singkat
          </label>
          <textarea
            id="deskripsi"
            name="deskripsi"
            rows={3}
            className="input"
            defaultValue={sedang?.deskripsi ?? ""}
          />
        </div>
        <div>
          <label className="label" htmlFor="status_verifikasi">
            Status verifikasi
          </label>
          <select
            id="status_verifikasi"
            name="status_verifikasi"
            className="input"
            defaultValue={sedang?.status_verifikasi ?? "terverifikasi"}
          >
            <option value="menunggu">Menunggu</option>
            <option value="terverifikasi">Terverifikasi</option>
            <option value="ditolak">Ditolak</option>
          </select>
        </div>
        <div className="flex items-end gap-2">
          <button className="btn-primary">Simpan</button>
          {sedang && (
            <Link href="/admin/taman-baca" className="btn-ghost">
              Batal
            </Link>
          )}
        </div>
      </form>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-slate-600">
              <th className="pb-2 pr-3">Nama</th>
              <th className="pb-2 pr-3">Kecamatan</th>
              <th className="pb-2 pr-3">Koordinat</th>
              <th className="pb-2 pr-3">Status</th>
              <th className="pb-2">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {daftar.length === 0 && (
              <tr>
                <td colSpan={5} className="py-3 text-slate-500">
                  Belum ada data taman baca.
                </td>
              </tr>
            )}
            {daftar.map((t) => (
              <tr key={t.id}>
                <td className="py-2 pr-3 text-slate-200">{t.nama}</td>
                <td className="py-2 pr-3 text-xs text-slate-500">
                  {kecamatan.find((k) => k.id === t.kecamatan_id)?.nama ?? "—"}
                </td>
                <td className="py-2 pr-3 text-xs tabular-nums text-slate-500">
                  {t.lat && t.lng ? `${t.lat}, ${t.lng}` : "—"}
                </td>
                <td className="py-2 pr-3">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] uppercase ring-1 ${
                      t.status_verifikasi === "terverifikasi"
                        ? "bg-emerald-950/60 text-emerald-300 ring-emerald-900"
                        : t.status_verifikasi === "ditolak"
                          ? "bg-red-950/60 text-red-300 ring-red-900"
                          : "bg-amber-950/60 text-amber-300 ring-amber-900"
                    }`}
                  >
                    {t.status_verifikasi}
                  </span>
                </td>
                <td className="py-2">
                  <div className="flex flex-wrap gap-1.5">
                    <Link
                      href={`/admin/taman-baca?edit=${t.id}`}
                      className="rounded border border-slate-700 px-2 py-0.5 text-xs text-slate-300 hover:border-slate-500"
                    >
                      Ubah
                    </Link>
                    {t.status_verifikasi !== "terverifikasi" && (
                      <form action={verifikasiTB}>
                        <input type="hidden" name="id" value={t.id} />
                        <input type="hidden" name="status" value="terverifikasi" />
                        <button className="rounded border border-emerald-900 px-2 py-0.5 text-xs text-emerald-300 hover:bg-emerald-950/50">
                          Verifikasi
                        </button>
                      </form>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
