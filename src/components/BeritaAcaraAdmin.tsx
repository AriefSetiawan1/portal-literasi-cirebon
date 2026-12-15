"use client";

import Link from "next/link";
import { hapusBA, simpanBA, ubahStatusBA } from "@/lib/actions/berita";
import { tanggal } from "@/lib/types";

export type BARow = {
  id: string;
  judul: string;
  tanggal_kegiatan: string;
  lokasi_teks: string;
  peserta: string | null;
  uraian: string;
  status: string;
  published_at: string | null;
  taman_baca_id: string | null;
  penulis_id: string;
};

export type TBOpsi = { id: string; nama: string };

export default function BeritaAcaraAdmin({
  daftar,
  tamanBaca,
  ke,
  edit,
  pesan,
}: {
  daftar: BARow[];
  tamanBaca: TBOpsi[];
  ke: string;
  edit?: BARow;
  pesan?: string;
}) {
  // Pengelola wajib menautkan taman baca yang ia kelola: RLS berita_acara
  // menolak insert dengan taman_baca_id kosong.
  const wajibTaut = ke.startsWith("/kelola");

  return (
    <div className="space-y-6">
      {pesan && (
        <p className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-300">
          {pesan}
        </p>
      )}

      <form action={simpanBA} className="card space-y-3">
        <h2 className="text-sm font-semibold">
          {edit ? "Ubah berita acara" : "Berita acara baru"}
        </h2>
        <input type="hidden" name="ke" value={ke} />
        {edit && <input type="hidden" name="id" value={edit.id} />}

        <div>
          <label className="label" htmlFor="judul">
            Judul
          </label>
          <input id="judul" name="judul" className="input" defaultValue={edit?.judul} required />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="tanggal_kegiatan">
              Tanggal kegiatan
            </label>
            <input
              id="tanggal_kegiatan"
              name="tanggal_kegiatan"
              type="date"
              className="input"
              defaultValue={edit?.tanggal_kegiatan}
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="taman_baca_id">
              Taman baca terkait
            </label>
            <select
              id="taman_baca_id"
              name="taman_baca_id"
              className="input"
              defaultValue={edit?.taman_baca_id ?? ""}
              required={wajibTaut}
            >
              <option value="">{wajibTaut ? "— Pilih taman baca —" : "Tidak terkait taman baca"}</option>
              {tamanBaca.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nama}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="lokasi_teks">
              Lokasi (teks)
            </label>
            <input
              id="lokasi_teks"
              name="lokasi_teks"
              className="input"
              defaultValue={edit?.lokasi_teks}
              placeholder="Contoh: Aula Taman Baca Sumber"
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="peserta">
              Peserta / pihak terlibat
            </label>
            <input
              id="peserta"
              name="peserta"
              className="input"
              defaultValue={edit?.peserta ?? ""}
              placeholder="Contoh: 25 siswa, 3 pengelola"
            />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="uraian">
            Uraian
          </label>
          <textarea
            id="uraian"
            name="uraian"
            rows={6}
            className="input"
            defaultValue={edit?.uraian}
            required
          />
        </div>

        <div>
          <label className="label" htmlFor="lampiran">
            Lampiran (jpg, png, webp, pdf — maks 2 MB)
          </label>
          <input
            id="lampiran"
            name="lampiran"
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            className="input file:mr-3 file:rounded file:border-0 file:bg-slate-800 file:px-2 file:py-1 file:text-xs file:text-slate-300"
          />
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <button name="status" value="draft" className="btn-ghost">
            Simpan sebagai draft
          </button>
          <button name="status" value="terpublikasi" className="btn-primary">
            Publikasikan
          </button>
          {edit && (
            <Link href={ke} className="btn-ghost">
              Batal
            </Link>
          )}
        </div>
      </form>

      <div className="card">
        <h2 className="text-sm font-semibold">Daftar berita acara</h2>
        <ul className="mt-3 divide-y divide-slate-800">
          {daftar.length === 0 && <li className="py-2 text-sm text-slate-500">Belum ada.</li>}
          {daftar.map((b) => (
            <li key={b.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] uppercase tracking-wide ring-1 ${
                      b.status === "terpublikasi"
                        ? "bg-emerald-950/60 text-emerald-300 ring-emerald-900"
                        : "bg-slate-800 text-slate-400 ring-slate-700"
                    }`}
                  >
                    {b.status}
                  </span>
                  <Link
                    href={`/berita-acara/${b.id}`}
                    className="truncate text-sm text-slate-200 hover:text-brand"
                  >
                    {b.judul}
                  </Link>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {tanggal(b.tanggal_kegiatan)} · {b.lokasi_teks}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <Link href={`${ke}?edit=${b.id}`} className="btn-ghost !px-2 !py-1 text-xs">
                  Ubah
                </Link>
                <form action={ubahStatusBA}>
                  <input type="hidden" name="ke" value={ke} />
                  <input type="hidden" name="id" value={b.id} />
                  <input
                    type="hidden"
                    name="status"
                    value={b.status === "terpublikasi" ? "draft" : "terpublikasi"}
                  />
                  <button className="btn-ghost !px-2 !py-1 text-xs">
                    {b.status === "terpublikasi" ? "Tarik ke draft" : "Publikasikan"}
                  </button>
                </form>
                <form
                  action={hapusBA}
                  onSubmit={(e) => {
                    if (!confirm("Hapus berita acara ini? Tindakan tidak bisa dibatalkan.")) {
                      e.preventDefault();
                    }
                  }}
                >
                  <input type="hidden" name="ke" value={ke} />
                  <input type="hidden" name="id" value={b.id} />
                  <button className="btn-danger !px-2 !py-1 text-xs">Hapus</button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
