import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { tanggal } from "@/lib/types";


type BA = {
  id: string;
  judul: string;
  tanggal_kegiatan: string;
  lokasi_teks: string;
  peserta: string | null;
  uraian: string;
  status: string;
  published_at: string | null;
  taman_baca: { id: string; nama: string } | null;
  profiles: { nama: string } | null;
  lampiran_berita_acara: { id: string; path_storage: string; nama_file: string; mime: string }[];
};

export default async function DetailBeritaAcara({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data } = await supabase
    .from("berita_acara")
    .select(
      "id, judul, tanggal_kegiatan, lokasi_teks, peserta, uraian, status, published_at, taman_baca(id,nama), profiles(nama), lampiran_berita_acara(id, path_storage, nama_file, mime)",
    )
    .eq("id", id)
    .maybeSingle();

  if (!data) notFound();
  const b = data as unknown as BA;

  const lampiran = (b.lampiran_berita_acara ?? []).map((l) => ({
    ...l,
    url: supabase.storage.from("berita-acara").getPublicUrl(l.path_storage).data.publicUrl,
  }));

  return (
    <article className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/berita-acara" className="text-xs text-slate-500 hover:text-slate-300">
        ← Semua berita acara
      </Link>

      {b.status === "draft" && (
        <p className="mt-4 rounded-lg border border-amber-900/60 bg-amber-950/30 px-3 py-2 text-xs text-amber-200">
          Status: draft. Hanya terlihat oleh penulis dan admin.
        </p>
      )}

      <h1 className="mt-4 text-2xl font-semibold tracking-tight leading-snug">{b.judul}</h1>

      <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs uppercase tracking-wide text-slate-600">Tanggal kegiatan</dt>
          <dd className="text-slate-300">{tanggal(b.tanggal_kegiatan)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-slate-600">Lokasi</dt>
          <dd className="text-slate-300">{b.taman_baca?.nama ?? b.lokasi_teks}</dd>
        </div>
        {b.peserta && (
          <div>
            <dt className="text-xs uppercase tracking-wide text-slate-600">Peserta / pihak terlibat</dt>
            <dd className="text-slate-300">{b.peserta}</dd>
          </div>
        )}
        <div>
          <dt className="text-xs uppercase tracking-wide text-slate-600">Penulis</dt>
          <dd className="text-slate-300">
            {b.profiles?.nama ?? "—"}
            {b.published_at ? ` · terbit ${tanggal(b.published_at)}` : ""}
          </dd>
        </div>
      </dl>

      <div className="mt-6 whitespace-pre-line text-sm leading-relaxed text-slate-300">
        {b.uraian}
      </div>

      {lampiran.length > 0 && (
        <div className="mt-8">
          <h2 className="text-xs uppercase tracking-wide text-slate-600">Lampiran</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {lampiran.map((l) =>
              l.mime.startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={l.id}
                  src={l.url}
                  alt={l.nama_file}
                  className="w-full rounded-lg border border-slate-800"
                />
              ) : (
                <a
                  key={l.id}
                  href={l.url}
                  target="_blank"
                  rel="noreferrer"
                  className="card text-sm text-indigo-300 hover:border-indigo-700"
                >
                  {l.nama_file}
                </a>
              ),
            )}
          </div>
        </div>
      )}
    </article>
  );
}
