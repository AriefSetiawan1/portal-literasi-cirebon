"use client";

import Link from "next/link";
import { hapusKegiatan, simpanKegiatan } from "./actions";
import type { TBOpsi } from "@/components/BeritaAcaraAdmin";
import { tanggal } from "@/lib/types";

export type KegRow = {
  id: string;
  nama: string;
  taman_baca_id: string;
  taman_baca_nama: string;
  mulai: string | null;
  selesai: string | null;
  deskripsi: string | null;
};

// Tampilan & input waktu memakai WIB agar tidak bergantung zona server.
function wib(iso: string | null, mode: "input" | "label") {
  if (!iso) return mode === "input" ? "" : "—";
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })
      .formatToParts(new Date(iso))
      .map((p) => [p.type, p.value]),
  );
  const t = `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
  return mode === "input" ? t : `${tanggal(iso)} · ${parts.hour}:${parts.minute} WIB`;
}

export default function KegiatanAdmin({
  daftar,
  tamanBaca,
  edit,
  pesan,
}: {
  daftar: KegRow[];
  tamanBaca: TBOpsi[];
  edit?: KegRow;
  pesan?: string;
}) {
  return (
    <div className="space-y-6">
      {pesan && (
        <p className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-300">
          {pesan}
        </p>
      )}

      {tamanBaca.length === 0 ? (
        <div className="card text-sm text-slate-500">
          Belum terhubung ke taman baca. Minta admin Dispusip menautkan akun Anda sebelum
          menambah kegiatan.
        </div>
      ) : (
        <form action={simpanKegiatan} className="card space-y-3">
          <h2 className="text-sm font-semibold">
            {edit ? "Ubah kegiatan" : "Kegiatan baru"}
          </h2>
          {edit && <input type="hidden" name="id" value={edit.id} />}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="nama">
                Nama kegiatan
              </label>
              <input id="nama" name="nama" className="input" defaultValue={edit?.nama} required />
            </div>
            <div>
              <label className="label" htmlFor="taman_baca_id">
                Taman baca
              </label>
              <select
                id="taman_baca_id"
                name="taman_baca_id"
                className="input"
                defaultValue={edit?.taman_baca_id ?? ""}
                required
              >
                <option value="">— Pilih taman baca —</option>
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
              <label className="label" htmlFor="mulai">
                Mulai (WIB)
              </label>
              <input
                id="mulai"
                name="mulai"
                type="datetime-local"
                className="input"
                defaultValue={wib(edit?.mulai ?? null, "input")}
              />
            </div>
            <div>
              <label className="label" htmlFor="selesai">
                Selesai (WIB)
              </label>
              <input
                id="selesai"
                name="selesai"
                type="datetime-local"
                className="input"
                defaultValue={wib(edit?.selesai ?? null, "input")}
              />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="deskripsi">
              Deskripsi
            </label>
            <textarea
              id="deskripsi"
              name="deskripsi"
              rows={3}
              className="input"
              defaultValue={edit?.deskripsi ?? ""}
            />
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button className="btn-primary">
              {edit ? "Simpan perubahan" : "Terbitkan kegiatan"}
            </button>
            {edit && (
              <Link href="/kelola/kegiatan" className="btn-ghost">
                Batal
              </Link>
            )}
          </div>
        </form>
      )}

      <div className="card">
        <h2 className="text-sm font-semibold">Kegiatan taman baca Anda</h2>
        <ul className="mt-3 divide-y divide-slate-800">
          {daftar.length === 0 && (
            <li className="py-2 text-sm text-slate-500">Belum ada kegiatan.</li>
          )}
          {daftar.map((k) => (
            <li key={k.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="text-sm text-slate-200">{k.nama}</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {k.taman_baca_nama} · {k.mulai ? wib(k.mulai, "label") : "jadwal belum diisi"}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {tamanBaca.length > 0 && (
                  <Link
                    href={`/kelola/kegiatan?edit=${k.id}`}
                    className="btn-ghost !px-2 !py-1 text-xs"
                  >
                    Ubah
                  </Link>
                )}
                {tamanBaca.length > 0 && (
                  <form
                    action={hapusKegiatan}
                    onSubmit={(e) => {
                      if (!confirm("Hapus kegiatan ini? Tindakan tidak bisa dibatalkan.")) {
                        e.preventDefault();
                      }
                    }}
                  >
                    <input type="hidden" name="id" value={k.id} />
                    <button className="btn-danger !px-2 !py-1 text-xs">Hapus</button>
                  </form>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
