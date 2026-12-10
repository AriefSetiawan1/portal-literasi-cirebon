import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { tandaiRespons } from "./actions";


const LABEL: Record<string, string> = {
  valid: "Valid",
  tidak_lengkap: "Tidak lengkap",
  perlu_pemeriksaan: "Perlu pemeriksaan",
  tidak_lolos_penyaring: "Tersaring",
};

type R = {
  id: string;
  status: string;
  created_at: string;
  wilayah_id: string | null;
  demografi: Record<string, string>;
};

export default async function ResponsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; pesan?: string }>;
}) {
  const { status, pesan } = await searchParams;
  const supabase = await createClient();

  let q = supabase
    .from("respons_survei")
    .select("id, status, created_at, wilayah_id, demografi, hasil_skor(tkm_individu, kategori)")
    .order("created_at", { ascending: false })
    .limit(100);
  if (status) q = q.eq("status", status);

  const [{ data }, { data: stat }] = await Promise.all([
    q,
    supabase.rpc("statistik_survei", { p_periode: null }),
  ]);

  const daftar = (data ?? []) as unknown as (R & {
    hasil_skor: { tkm_individu: number; kategori: string } | { tkm_individu: number; kategori: string }[] | null;
  })[];
  const perStatus = (stat ?? []) as { status: string; jumlah: number }[];

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Data survei</h2>
        <p className="mt-1 text-sm text-slate-500">
          Akses detail jawaban individu dibatasi di sini, tidak di dashboard. Jangan pernah
          menampilkan jawaban individu ke publik.
        </p>
      </div>

      {pesan && (
        <p className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-300">
          {pesan}
        </p>
      )}

      <div className="flex flex-wrap gap-1.5">
        <Link
          href="/admin/respons"
          className={`rounded-md px-2.5 py-1 text-xs ring-1 ${
            !status ? "bg-slate-800 text-white ring-slate-700" : "text-slate-400 ring-slate-800"
          }`}
        >
          Semua
        </Link>
        {perStatus.map((s) => (
          <Link
            key={s.status}
            href={`/admin/respons?status=${s.status}`}
            className={`rounded-md px-2.5 py-1 text-xs ring-1 ${
              status === s.status
                ? "bg-slate-800 text-white ring-slate-700"
                : "text-slate-400 ring-slate-800"
            }`}
          >
            {LABEL[s.status] ?? s.status} ({s.jumlah})
          </Link>
        ))}
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-slate-600">
              <th className="pb-2 pr-3">Waktu</th>
              <th className="pb-2 pr-3">Status</th>
              <th className="pb-2 pr-3">Usia</th>
              <th className="pb-2 pr-3">TKM</th>
              <th className="pb-2">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {daftar.length === 0 && (
              <tr>
                <td colSpan={5} className="py-3 text-slate-500">
                  Belum ada respons.
                </td>
              </tr>
            )}
            {daftar.map((r) => {
              const h = Array.isArray(r.hasil_skor) ? r.hasil_skor[0] : r.hasil_skor;
              return (
                <tr key={r.id}>
                  <td className="py-2 pr-3 text-xs text-slate-400">
                    {new Date(r.created_at).toLocaleString("id-ID", {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </td>
                  <td className="py-2 pr-3">
                    <span className="text-xs text-slate-300">{LABEL[r.status] ?? r.status}</span>
                  </td>
                  <td className="py-2 pr-3 text-xs text-slate-400">{r.demografi?.usia ?? "—"}</td>
                  <td className="py-2 pr-3 text-xs tabular-nums text-slate-300">
                    {h ? h.tkm_individu : "—"}
                  </td>
                  <td className="py-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Link
                        href={`/admin/respons/${r.id}`}
                        className="rounded border border-slate-700 px-2 py-0.5 text-xs text-slate-300 hover:border-slate-500"
                      >
                        Detail
                      </Link>
                      <form action={tandaiRespons}>
                        <input type="hidden" name="id" value={r.id} />
                        <input
                          type="hidden"
                          name="status"
                          value={r.status === "perlu_pemeriksaan" ? "valid" : "perlu_pemeriksaan"}
                        />
                        <button className="rounded border border-slate-700 px-2 py-0.5 text-xs text-slate-400 hover:border-slate-500">
                          {r.status === "perlu_pemeriksaan" ? "Tandai valid" : "Perlu periksa"}
                        </button>
                      </form>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
