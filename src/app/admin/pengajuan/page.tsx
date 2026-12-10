import { createClient } from "@/lib/supabase/server";
import { putuskanPengajuan } from "./actions";


type PG = {
  id: string;
  tipe: string;
  status: string;
  payload: Record<string, unknown>;
  catatan_admin: string | null;
  created_at: string;
  target_id: string | null;
  profiles: { nama: string } | null;
};

const WARNA: Record<string, string> = {
  menunggu: "bg-amber-950/60 text-amber-300 ring-amber-900",
  disetujui: "bg-emerald-950/60 text-emerald-300 ring-emerald-900",
  perlu_revisi: "bg-sky-950/60 text-sky-300 ring-sky-900",
  ditolak: "bg-red-950/60 text-red-300 ring-red-900",
};

export default async function PengajuanPage({
  searchParams,
}: {
  searchParams: Promise<{ pesan?: string }>;
}) {
  const { pesan } = await searchParams;
  const supabase = await createClient();

  const { data } = await supabase
    .from("pengajuan")
    .select("id, tipe, status, payload, catatan_admin, created_at, target_id, profiles:pengelola_id(nama)")
    .order("created_at", { ascending: false })
    .limit(100);

  const daftar = (data ?? []) as unknown as PG[];

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Pengajuan perubahan data</h2>
        <p className="mt-1 text-sm text-slate-500">
          Data taman baca dan kegiatan baru tampil publik hanya setelah disetujui.
        </p>
      </div>

      {pesan && (
        <p className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-300">
          {pesan}
        </p>
      )}

      {daftar.length === 0 && <div className="card text-sm text-slate-500">Belum ada pengajuan.</div>}

      {daftar.map((p) => (
        <div key={p.id} className="card">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded px-2 py-0.5 text-[10px] uppercase tracking-wide ring-1 ${WARNA[p.status]}`}>
              {p.status.replace("_", " ")}
            </span>
            <span className="text-xs text-slate-400">{p.tipe === "taman_baca" ? "Taman baca" : "Kegiatan"}</span>
            <span className="text-xs text-slate-600">
              · {p.profiles?.nama ?? "—"} ·{" "}
              {new Date(p.created_at).toLocaleDateString("id-ID", { dateStyle: "medium" })}
              {p.target_id ? " · perubahan data" : " · data baru"}
            </span>
          </div>

          <dl className="mt-3 grid gap-1.5 text-sm sm:grid-cols-2">
            {Object.entries(p.payload ?? {}).map(([k, v]) => (
              <div key={k}>
                <dt className="text-[11px] uppercase tracking-wide text-slate-600">{k}</dt>
                <dd className="text-slate-300">{String(v ?? "—")}</dd>
              </div>
            ))}
          </dl>

          {p.catatan_admin && (
            <p className="mt-2 text-xs text-slate-500">Catatan admin: {p.catatan_admin}</p>
          )}

          {p.status === "menunggu" && (
            <form action={putuskanPengajuan} className="mt-4 space-y-2 border-t border-slate-800 pt-3">
              <input type="hidden" name="id" value={p.id} />
              <input
                name="catatan"
                className="input"
                placeholder="Catatan untuk pengelola (wajib untuk revisi/tolak)"
              />
              <div className="flex flex-wrap gap-2">
                <button name="aksi" value="disetujui" className="btn-primary !py-1.5 text-xs">
                  Setujui & terbitkan
                </button>
                <button name="aksi" value="perlu_revisi" className="btn-ghost !py-1.5 text-xs">
                  Minta revisi
                </button>
                <button name="aksi" value="ditolak" className="btn-danger !py-1.5 text-xs">
                  Tolak
                </button>
              </div>
            </form>
          )}
        </div>
      ))}
    </div>
  );
}
