import Link from "next/link";
import { notFound } from "next/navigation";
import Ikon from "@/components/Ikon";
import { createClient } from "@/lib/supabase/server";
import { tanggal } from "@/lib/types";

type Lampiran = {
  id: string;
  path_storage: string;
  nama_file: string;
  mime: string;
};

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
  lampiran_berita_acara: Lampiran[];
};

function jenisBerkas(mime: string, nama: string) {
  if (mime.startsWith("image/")) return "Gambar";
  if (mime === "application/pdf") return "PDF";
  const ekstensi = nama.split(".").pop();
  return ekstensi ? ekstensi.toUpperCase() : "Berkas";
}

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
    jenis: jenisBerkas(l.mime, l.nama_file),
  }));

  return (
    <article className="mx-auto max-w-4xl px-4 py-8 md:px-6 lg:px-8 lg:py-12">
      <Link
        href="/berita-acara"
        className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-muted transition hover:text-brand"
      >
        <span aria-hidden="true">←</span>
        Semua berita acara
      </Link>

      {b.status === "draft" && (
        <div className="banner banner-warn mt-4 flex items-start gap-2">
          <Ikon nama="alert" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Status: draft. Hanya terlihat oleh penulis dan admin.</span>
        </div>
      )}

      <header className="mt-5">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-brand">
            Dokumentasi Kegiatan
          </p>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em] ${
              b.status === "terpublikasi" ? "bg-ok-tint text-ok" : "bg-warn-tint text-warn"
            }`}
          >
            <Ikon nama="check" className="h-3.5 w-3.5" />
            {b.status === "terpublikasi" ? "Terpublikasi" : "Draft"}
          </span>
        </div>
        <h1 className="mt-2 text-3xl font-extrabold leading-tight tracking-tight text-ink md:text-4xl">
          {b.judul}
        </h1>
      </header>

      <section className="mt-8 rounded-2xl border border-line bg-card p-5 shadow-[0_4px_20px_-2px_rgba(15,94,92,0.06)] md:p-6">
        <h2 className="text-xs font-bold uppercase tracking-[0.1em] text-brand">
          Informasi Kegiatan
        </h2>
        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-5">
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-muted">
              Tanggal kegiatan
            </dt>
            <dd className="mt-1 text-sm font-semibold leading-relaxed text-ink">
              {tanggal(b.tanggal_kegiatan)}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-muted">
              Lokasi
            </dt>
            <dd className="mt-1 text-sm font-semibold leading-relaxed text-ink">
              {b.taman_baca?.nama ?? b.lokasi_teks}
            </dd>
          </div>
          {b.peserta && (
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-muted">
                Peserta
              </dt>
              <dd className="mt-1 text-sm font-semibold leading-relaxed text-ink">
                {b.peserta}
              </dd>
            </div>
          )}
          {b.profiles?.nama && (
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-muted">
                Penulis
              </dt>
              <dd className="mt-1 text-sm font-semibold leading-relaxed text-ink">
                {b.profiles.nama}
              </dd>
            </div>
          )}
          {b.published_at && (
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-muted">
                Diterbitkan
              </dt>
              <dd className="mt-1 text-sm font-semibold leading-relaxed text-ink">
                {tanggal(b.published_at)}
              </dd>
            </div>
          )}
        </dl>
      </section>

      <section className="mt-6 rounded-2xl border border-line bg-card p-6 shadow-[0_4px_20px_-2px_rgba(15,94,92,0.06)] md:p-8">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-tint text-brand">
            <Ikon nama="file" className="h-4 w-4" />
          </span>
          <h2 className="text-lg font-bold text-ink">Uraian Kegiatan</h2>
        </div>
        <div className="mt-4 whitespace-pre-line text-[15px] leading-[1.9] text-ink">
          {b.uraian}
        </div>
      </section>

      {lampiran.length > 0 && (
        <section className="mt-6 rounded-2xl border border-line bg-card p-6 shadow-[0_4px_20px_-2px_rgba(15,94,92,0.06)] md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-tint text-brand">
                <Ikon nama="book" className="h-4 w-4" />
              </span>
              <h2 className="text-lg font-bold text-ink">Lampiran</h2>
            </div>
            <span className="text-xs font-semibold text-muted">
              {lampiran.length} berkas
            </span>
          </div>

          <div
            className={`mt-4 grid grid-cols-1 gap-4 ${
              lampiran.length > 1 ? "sm:grid-cols-2" : ""
            }`}
          >
            {lampiran.map((l) =>
              l.mime.startsWith("image/") ? (
                <figure
                  key={l.id}
                  className="overflow-hidden rounded-xl border border-line bg-canvas"
                >
                  <a href={l.url} target="_blank" rel="noreferrer" className="block">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={l.url}
                      alt={l.nama_file}
                      className={`w-full transition duration-300 hover:scale-[1.02] ${
                        lampiran.length === 1
                          ? "h-64 bg-canvas object-contain md:h-80"
                          : "h-48 object-cover"
                      }`}
                    />
                  </a>
                  <figcaption className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs">
                    <span className="truncate font-semibold text-ink">{l.nama_file}</span>
                    <a
                      href={l.url}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 font-bold text-brand hover:underline"
                    >
                      Buka
                    </a>
                  </figcaption>
                </figure>
              ) : (
                <a
                  key={l.id}
                  href={l.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-3 rounded-xl border border-line bg-canvas p-4 transition hover:border-brand/40 hover:bg-brand-tint/40"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-card text-brand shadow-sm">
                    <Ikon nama="file" className="h-5 w-5" />
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-bold text-ink">{l.nama_file}</span>
                    <span className="text-xs text-muted">{l.jenis} · Buka lampiran</span>
                  </span>
                  <Ikon nama="arrow" className="ml-auto h-4 w-4 shrink-0 text-brand" />
                </a>
              ),
            )}
          </div>
        </section>
      )}
    </article>
  );
}

