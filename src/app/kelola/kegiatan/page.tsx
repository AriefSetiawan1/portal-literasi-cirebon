import { createClient } from "@/lib/supabase/server";
import { profilSaya } from "@/lib/auth";
import KegiatanAdmin, { type KegRow } from "./KegiatanAdmin";

type Tautan = { taman_baca: { id: string; nama: string } | null };

export default async function KegiatanPengelola({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; pesan?: string }>;
}) {
  const { edit, pesan } = await searchParams;
  const sesi = await profilSaya();
  const supabase = await createClient();

  const { data: tautanRaw } = await supabase
    .from("pengelola_taman_baca")
    .select("taman_baca(id, nama)")
    .eq("user_id", sesi?.userId ?? "");

  const tamanBaca = (((tautanRaw ?? []) as unknown as Tautan[])
    .map((t) => t.taman_baca)
    .filter((t): t is { id: string; nama: string } => !!t));
  const namaTb = new Map(tamanBaca.map((t) => [t.id, t.nama]));

  const { data: kegiatanRaw } =
    tamanBaca.length > 0
      ? await supabase
          .from("kegiatan_literasi")
          .select("id, nama, taman_baca_id, mulai, selesai, deskripsi")
          .in(
            "taman_baca_id",
            tamanBaca.map((t) => t.id),
          )
          .order("mulai", { ascending: false, nullsFirst: false })
          .limit(100)
      : { data: [] };

  const daftar: KegRow[] = ((kegiatanRaw ?? []) as Omit<KegRow, "taman_baca_nama">[]).map(
    (k) => ({ ...k, taman_baca_nama: namaTb.get(k.taman_baca_id) ?? "—" }),
  );

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Kegiatan literasi</h2>
        <p className="mt-1 text-sm text-slate-500">
          Kegiatan untuk taman baca yang Anda kelola langsung terbit tanpa persetujuan admin.
        </p>
      </div>
      <KegiatanAdmin
        daftar={daftar}
        tamanBaca={tamanBaca}
        edit={daftar.find((k) => k.id === edit)}
        pesan={pesan}
      />
    </div>
  );
}
