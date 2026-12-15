"use client";

import { useState } from "react";
import { ajukanData } from "./actions";
import PetaPilihLokasi from "@/components/PetaPilihLokasi";

type TB = {
  id: string;
  nama: string;
  alamat: string | null;
  kecamatan_id: string | null;
  lat: number | null;
  lng: number | null;
  deskripsi: string | null;
};
type Kec = { id: string; nama: string };

export default function PengajuanForm({ tbMilik, kecamatan }: { tbMilik: TB[]; kecamatan: Kec[] }) {
  const [targetId, setTargetId] = useState("");
  const pilih = tbMilik.find((t) => t.id === targetId);

  return (
    <form action={ajukanData} className="card grid gap-3 sm:grid-cols-2">
      <h3 className="text-sm font-semibold sm:col-span-2">Pengajuan baru</h3>

      <div>
        <label className="label" htmlFor="tipe">
          Jenis data
        </label>
        <select id="tipe" name="tipe" className="input" defaultValue="taman_baca">
          <option value="taman_baca">Taman baca</option>
          <option value="kegiatan">Kegiatan literasi</option>
        </select>
      </div>
      <div>
        <label className="label" htmlFor="target_id">
          Ubah data yang sudah ada (opsional)
        </label>
        <select
          id="target_id"
          name="target_id"
          className="input"
          value={targetId}
          onChange={(e) => setTargetId(e.target.value)}
        >
          <option value="">Data baru</option>
          {tbMilik.map((t) => (
            <option key={t.id} value={t.id}>
              {t.nama}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="label" htmlFor="nama">
          Nama
        </label>
        <input key={targetId} id="nama" name="nama" className="input" defaultValue={pilih?.nama ?? ""} required />
      </div>
      <PetaPilihLokasi key={targetId || "baru"} kecamatan={kecamatan} awal={pilih ?? undefined} />

      <div className="sm:col-span-2">
        <label className="label" htmlFor="deskripsi">
          Deskripsi
        </label>
        <textarea
          key={targetId}
          id="deskripsi"
          name="deskripsi"
          rows={3}
          className="input"
          defaultValue={pilih?.deskripsi ?? ""}
        />
      </div>
      <div className="flex items-end">
        <button className="btn-primary">Kirim pengajuan</button>
      </div>
    </form>
  );
}
