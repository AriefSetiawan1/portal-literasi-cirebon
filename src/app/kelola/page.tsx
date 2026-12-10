import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { profilSaya } from "@/lib/auth";


export default async function KelolaRingkasan() {
  const sesi = await profilSaya();
  const supabase = await createClient();

  const [{ data: tautanRaw }, { data: notifRaw }, { data: pengajuanRaw }] = await Promise.all([
    supabase
      .from("pengelola_taman_baca")
      .select("taman_baca(id, nama, alamat, status_verifikasi)")
      .eq("user_id", sesi?.userId ?? ""),
    supabase
      .from("notifikasi")
      .select("id, pesan, dibaca, created_at")
      .order("created_at", { ascending: false })
      .limit(10),
    supabase.from("pengajuan").select("id, status").limit(200),
  ]);

  const tb = ((tautanRaw ?? []) as unknown as { taman_baca: { id: string; nama: string; alamat: string | null; status_verifikasi: string } | null }[])
    .map((t) => t.taman_baca)
    .filter((t): t is { id: string; nama: string; alamat: string | null; status_verifikasi: string } => !!t);

  const notif = (notifRaw ?? []) as { id: string; pesan: string; dibaca: boolean; created_at: string }[];
  const menunggu = (pengajuanRaw ?? []).filter((p) => p.status === "menunggu").length;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card">
          <p className="label">Taman baca Anda</p>
          <p className="text-3xl font-semibold tabular-nums">{tb.length}</p>
        </div>
        <div className="card">
          <p className="label">Pengajuan menunggu</p>
          <p className="text-3xl font-semibold tabular-nums">{menunggu}</p>
        </div>
        <div className="card">
          <p className="label">Notifikasi belum dibaca</p>
          <p className="text-3xl font-semibold tabular-nums">
            {notif.filter((n) => !n.dibaca).length}
          </p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card">
          <h2 className="text-sm font-semibold">Taman baca yang Anda kelola</h2>
          <ul className="mt-3 divide-y divide-slate-800 text-sm">
            {tb.length === 0 && (
              <li className="py-2 text-slate-500">
                Belum terhubung ke taman baca. Hubungi admin Dispusip.
              </li>
            )}
            {tb.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-2 py-2.5">
                <div>
                  <p className="text-slate-200">{t.nama}</p>
                  <p className="text-xs text-slate-500">{t.alamat ?? "—"}</p>
                </div>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] uppercase ring-1 ${
                    t.status_verifikasi === "terverifikasi"
                      ? "bg-emerald-950/60 text-emerald-300 ring-emerald-900"
                      : "bg-amber-950/60 text-amber-300 ring-amber-900"
                  }`}
                >
                  {t.status_verifikasi}
                </span>
              </li>
            ))}
          </ul>
          <Link href="/kelola/pengajuan" className="btn-primary mt-4 !py-1.5 text-xs">
            Ajukan data
          </Link>
        </div>

        <div className="card">
          <h2 className="text-sm font-semibold">Notifikasi</h2>
          <ul className="mt-3 divide-y divide-slate-800 text-sm">
            {notif.length === 0 && <li className="py-2 text-slate-500">Belum ada notifikasi.</li>}
            {notif.map((n) => (
              <li key={n.id} className="py-2.5">
                <p className="text-slate-300">{n.pesan}</p>
                <p className="text-xs text-slate-600">
                  {new Date(n.created_at).toLocaleString("id-ID", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
