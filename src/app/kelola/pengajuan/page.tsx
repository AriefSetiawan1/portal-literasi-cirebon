import { createClient } from "@/lib/supabase/server";
import { profilSaya } from "@/lib/auth";
import PengajuanForm from "./PengajuanForm";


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
      supabase
        .from("taman_baca")
        .select("id, nama, alamat, kecamatan_id, lat, lng, deskripsi")
        .order("nama"),
      supabase
        .from("pengajuan")
        .select("id, tipe, status, payload, catatan_admin, created_at")
        .order("created_at", { ascending: false })
        .limit(50),
      supabase.from("pengelola_taman_baca").select("taman_baca_id").eq("user_id", sesi?.userId ?? ""),
      supabase.from("wilayah").select("id, nama").eq("tipe", "kecamatan").order("nama"),
    ]);

  const semuaTb = (tbRaw ?? []) as {
    id: string;
    nama: string;
    alamat: string | null;
    kecamatan_id: string | null;
    lat: number | null;
    lng: number | null;
    deskripsi: string | null;
  }[];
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
        <h2 className="text-lg font-semibold">Ajukan data taman baca</h2>
        <p className="mt-1 text-sm text-slate-500">
          Penambahan dan perubahan data taman baca wajib diverifikasi admin sebelum terbit.
          Kegiatan literasi dikelola di menu Kegiatan.
        </p>
      </div>

      {pesan && (
        <p className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-300">
          {pesan}
        </p>
      )}

      <PengajuanForm tbMilik={tbMilik} kecamatan={kecamatan} />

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
