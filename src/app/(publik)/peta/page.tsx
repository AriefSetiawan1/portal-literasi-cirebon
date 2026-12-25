import MapClient, { type Titik } from "./MapClient";
import { createClient } from "@/lib/supabase/server";


export default async function PetaPage() {
  const supabase = await createClient();

  const [{ data: tbRaw }, { data: kegiatanRaw }] = await Promise.all([
    supabase
      .from("taman_baca")
      .select("id, nama, alamat, lat, lng, deskripsi")
      .eq("status_verifikasi", "terverifikasi")
      .eq("aktif", true)
      .not("lat", "is", null)
      .not("lng", "is", null),
    supabase
      .from("kegiatan_literasi")
      .select("id, nama, mulai, taman_baca(nama)")
      .eq("status_verifikasi", "terverifikasi")
      .gte("mulai", new Date().toISOString())
      .order("mulai")
      .limit(8),
  ]);

  const titik = ((tbRaw ?? []) as Titik[]).map((t) => ({
    ...t,
    lat: Number(t.lat),
    lng: Number(t.lng),
  }));

  type Keg = { id: string; nama: string; mulai: string | null; taman_baca: { nama: string } | null };
  const kegiatan = (kegiatanRaw ?? []) as unknown as Keg[];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Peta Literasi</h1>

      <div className="mt-6">
        {titik.length ? (
          <MapClient titik={titik} />
        ) : (
          <div className="card">
            <p className="text-sm text-slate-300">Belum ada taman baca terverifikasi berkoordinat.</p>
            <p className="mt-1 text-xs text-slate-500">
              Admin perlu menambahkan data taman baca lalu memverifikasinya.
            </p>
          </div>
        )}
      </div>

      <div className="mt-8">
        <div className="card">
          <h2 className="text-sm font-semibold">Taman baca terverifikasi ({titik.length})</h2>
          <ul className="mt-3 divide-y divide-slate-800 text-sm">
            {titik.length === 0 && <li className="py-2 text-slate-500">Belum ada data.</li>}
            {titik.map((t) => (
              <li key={t.id} className="py-2.5">
                <p className="font-medium text-slate-200">{t.nama}</p>
                <p className="text-xs text-slate-500">{t.alamat ?? "Alamat belum diisi"}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="card mt-4">
        <h2 className="text-sm font-semibold">Kegiatan literasi mendatang</h2>
        <ul className="mt-3 divide-y divide-slate-800 text-sm">
          {kegiatan.length === 0 && <li className="py-2 text-slate-500">Belum ada kegiatan terjadwal.</li>}
          {kegiatan.map((k) => (
            <li key={k.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <span className="text-slate-200">{k.nama}</span>
              <span className="text-xs text-slate-500">
                {k.taman_baca?.nama ?? "—"} ·{" "}
                {k.mulai ? new Date(k.mulai).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "—"}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
