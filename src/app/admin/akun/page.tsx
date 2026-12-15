import { createClient } from "@/lib/supabase/server";
import { buatAkun, ubahAkun } from "./actions";


type P = { id: string; nama: string; role: string; is_active: boolean; created_at: string };

export default async function AkunPage({
  searchParams,
}: {
  searchParams: Promise<{ pesan?: string }>;
}) {
  const { pesan } = await searchParams;
  const supabase = await createClient();

  const [{ data: profilRaw }, { data: tbRaw }, { data: tautanRaw }] = await Promise.all([
    supabase.from("profiles").select("id, nama, role, is_active, created_at").order("created_at"),
    supabase.from("taman_baca").select("id, nama").order("nama"),
    supabase.from("pengelola_taman_baca").select("user_id, taman_baca_id"),
  ]);

  const profil = (profilRaw ?? []) as P[];
  const tamanBaca = (tbRaw ?? []) as { id: string; nama: string }[];
  const tautan = (tautanRaw ?? []) as { user_id: string; taman_baca_id: string }[];

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Akun dan hak akses</h2>
        <p className="mt-1 text-sm text-slate-500">
          Akun pengelola dapat dibuat tanpa taman baca. Tanpa tautan ke taman baca, pengelola belum
          dapat mengelola berita acara dan hanya melihat taman baca kosong di panel kelola.
        </p>
      </div>

      {pesan && (
        <p className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-300">
          {pesan}
        </p>
      )}

      <form action={buatAkun} className="card grid gap-3 sm:grid-cols-2">
        <h3 className="text-sm font-semibold sm:col-span-2">Buat akun</h3>
        <div>
          <label className="label" htmlFor="nama">
            Nama
          </label>
          <input id="nama" name="nama" className="input" required />
        </div>
        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input id="email" name="email" type="email" className="input" required />
        </div>
        <div>
          <label className="label" htmlFor="password">
            Kata sandi (min. 8 karakter)
          </label>
          <input id="password" name="password" type="text" className="input" required minLength={8} />
        </div>
        <div>
          <label className="label" htmlFor="role">
            Peran
          </label>
          <select id="role" name="role" className="input" defaultValue="pengelola">
            <option value="pengelola">Pengelola taman baca</option>
            <option value="admin">Admin Dispusip</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="taman_baca_id">
            Taman baca (untuk pengelola, opsional)
          </label>
          <select id="taman_baca_id" name="taman_baca_id" className="input">
            <option value="">— Tanpa taman baca —</option>
            {tamanBaca.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nama}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end">
          <button className="btn-primary">Buat akun</button>
        </div>
      </form>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-slate-600">
              <th className="pb-2 pr-3">Nama</th>
              <th className="pb-2 pr-3">Peran</th>
              <th className="pb-2 pr-3">Taman baca</th>
              <th className="pb-2 pr-3">Status</th>
              <th className="pb-2">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {profil.map((p) => (
              <tr key={p.id}>
                <td className="py-2 pr-3 text-slate-200">{p.nama}</td>
                <td className="py-2 pr-3 text-xs text-slate-400">{p.role}</td>
                <td className="py-2 pr-3 text-xs text-slate-500">
                  {tautan
                    .filter((t) => t.user_id === p.id)
                    .map((t) => tamanBaca.find((b) => b.id === t.taman_baca_id)?.nama)
                    .filter(Boolean)
                    .join(", ") || "—"}
                </td>
                <td className="py-2 pr-3">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] uppercase ring-1 ${
                      p.is_active
                        ? "bg-emerald-950/60 text-emerald-300 ring-emerald-900"
                        : "bg-slate-800 text-slate-400 ring-slate-700"
                    }`}
                  >
                    {p.is_active ? "aktif" : "nonaktif"}
                  </span>
                </td>
                <td className="py-2">
                  <form action={ubahAkun}>
                    <input type="hidden" name="id" value={p.id} />
                    <input type="hidden" name="is_active" value={String(!p.is_active)} />
                    <button className="rounded border border-slate-700 px-2 py-0.5 text-xs text-slate-400 hover:border-slate-500">
                      {p.is_active ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
