import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Pertanyaan } from "@/lib/types";
import {
  batalkanVersi,
  buatVersiBaru,
  geserPertanyaan,
  hapusOpsi,
  hapusPertanyaan,
  simpanOpsi,
  simpanPertanyaan,
  tambahOpsi,
  tambahPertanyaan,
} from "./actions";

const PERAN_LABEL: Record<string, string> = {
  penyaring: "Penyaring",
  demografi: "Demografi",
  indikator_inti: "Indikator inti",
  dimensi: "Dimensi",
};

export default async function AdminInstrumen({
  searchParams,
}: {
  searchParams: Promise<{ pesan?: string; batal?: string }>;
}) {
  const { pesan, batal } = await searchParams;
  const supabase = await createClient();

  const { data: instrumen } = await supabase
    .from("instrumen")
    .select("id, nama, versi, periode_survei(nama, tahun)")
    .eq("aktif", true)
    .order("versi", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!instrumen) {
    return <p className="text-sm text-slate-500">Belum ada instrumen aktif.</p>;
  }

  const [{ data: daftarRaw }, { count: jumlahRespons }] = await Promise.all([
    supabase
      .from("pertanyaan")
      .select("id, kode_soal, nomor_tampil, teks, tipe, peran, dimensi, is_reverse, wajib, urutan, opsi_jawaban(id, label, skor, urutan)")
      .eq("instrumen_id", instrumen.id)
      .order("urutan"),
    supabase
      .from("respons_survei")
      .select("*", { count: "exact", head: true })
      .eq("instrumen_id", instrumen.id),
  ]);

  const daftar = ((daftarRaw ?? []) as unknown as Pertanyaan[]).map((p) => ({
    ...p,
    opsi_jawaban: [...(p.opsi_jawaban ?? [])].sort((a, b) => a.urutan - b.urutan),
  }));

  const terkunci = (jumlahRespons ?? 0) > 0;
  const periode = instrumen.periode_survei as unknown as { nama: string; tahun: number } | null;

  return (
    <div className="space-y-5">
      {pesan && (
        <p className="banner banner-info">{pesan}</p>
      )}

      <div className="card flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="label">Instrumen aktif</p>
          <p className="text-lg font-bold text-ink">
            {instrumen.nama} <span className="text-muted">· versi {instrumen.versi}</span>
          </p>
          <p className="text-xs text-muted">
            {periode ? `${periode.nama} ${periode.tahun}` : "—"} · {daftar.length} pertanyaan ·{" "}
            {jumlahRespons ?? 0} respons
          </p>
        </div>
        {terkunci ? (
          <form action={buatVersiBaru}>
            <input type="hidden" name="instrumen_id" value={instrumen.id} />
            <button className="btn btn-primary">Buat versi baru</button>
          </form>
        ) : (
          instrumen.versi > 1 && (
            <Link href="/admin/instrumen?batal=1" className="btn btn-ghost">
              Batalkan versi ini
            </Link>
          )
        )}
      </div>

      {batal === "1" && !terkunci && instrumen.versi > 1 && (
        <div className="banner banner-warn">
          <p className="font-semibold">Batalkan versi {instrumen.versi}?</p>
          <p className="mt-1">
            Versi {instrumen.versi} beserta pertanyaan dan opsinya akan dihapus, lalu versi{" "}
            {instrumen.versi - 1} aktif kembali. Tindakan ini tidak bisa diurungkan.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <form action={batalkanVersi}>
              <input type="hidden" name="instrumen_id" value={instrumen.id} />
              <button className="btn btn-danger">Ya, hapus versi {instrumen.versi}</button>
            </form>
            <Link href="/admin/instrumen" className="btn btn-ghost">
              Jangan, kembali
            </Link>
          </div>
        </div>
      )}

      {terkunci && (
        <p className="banner banner-warn">
          Instrumen ini sudah menerima {jumlahRespons} respons, jadi pertanyaan dikunci agar hasil
          lama tetap sebanding. Klik <strong>Buat versi baru</strong> untuk menyalin seluruh
          pertanyaan ke versi berikutnya, lalu ubah salinannya.
        </p>
      )}

      {daftar.map((p) => (
        <details key={p.id} className="card" open={!terkunci && daftar.length <= 3}>
          <summary className="flex cursor-pointer flex-wrap items-center gap-2 text-sm font-semibold text-ink">
            <span className="badge border border-line bg-brand-tint text-brand">{p.kode_soal}</span>
            <span className="text-muted">no. {p.nomor_tampil}</span>
            <span className="badge border border-line bg-card text-muted">{PERAN_LABEL[p.peran]}</span>
            <span className="flex-1">{p.teks}</span>
            <span className="text-xs font-normal text-muted">
              {p.opsi_jawaban.length} opsi{p.is_reverse ? " · reverse" : ""}
              {p.wajib ? "" : " · opsional"}
            </span>
          </summary>

          <div className="mt-4 space-y-4 border-t border-line pt-4">
            {!terkunci && (
              <>
                <form action={simpanPertanyaan} className="grid gap-3 md:grid-cols-[1fr_1fr]">
                  <input type="hidden" name="id" value={p.id} />
                  <label className="md:col-span-2">
                    <span className="label">Teks pertanyaan</span>
                    <textarea name="teks" defaultValue={p.teks} className="input" rows={2} required />
                  </label>
                  <label>
                    <span className="label">Tipe</span>
                    <select name="tipe" defaultValue={p.tipe} className="input">
                      <option value="pilihan">Pilihan</option>
                      <option value="likert">Likert</option>
                      <option value="wilayah">Wilayah</option>
                    </select>
                  </label>
                  <label>
                    <span className="label">Peran</span>
                    <select name="peran" defaultValue={p.peran} className="input">
                      {Object.entries(PERAN_LABEL).map(([v, l]) => (
                        <option key={v} value={v}>
                          {l}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span className="label">Dimensi (isi bila peran = dimensi)</span>
                    <select name="dimensi" defaultValue={p.dimensi ?? ""} className="input">
                      <option value="">—</option>
                      <option value="pra">Pra membaca</option>
                      <option value="saat">Saat membaca</option>
                      <option value="pasca">Pasca membaca</option>
                    </select>
                  </label>
                  <label>
                    <span className="label">Nomor tampil</span>
                    <input type="number" name="nomor_tampil" defaultValue={p.nomor_tampil} className="input" />
                  </label>
                  <div className="flex items-center gap-4 text-sm text-ink">
                    <label className="flex items-center gap-2">
                      <input type="checkbox" name="wajib" defaultChecked={p.wajib} className="h-4 w-4 accent-brand" />
                      Wajib
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" name="is_reverse" defaultChecked={p.is_reverse} className="h-4 w-4 accent-brand" />
                      Skor dibalik
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-2 md:col-span-2">
                    <button className="btn btn-primary">Simpan pertanyaan</button>
                  </div>
                </form>

                <div className="flex flex-wrap gap-2">
                  <form action={geserPertanyaan}>
                    <input type="hidden" name="id" value={p.id} />
                    <input type="hidden" name="instrumen_id" value={instrumen.id} />
                    <input type="hidden" name="urutan" value={p.urutan} />
                    <input type="hidden" name="arah" value="naik" />
                    <button className="btn btn-ghost !px-2 !py-1 text-xs">↑ Naik</button>
                  </form>
                  <form action={geserPertanyaan}>
                    <input type="hidden" name="id" value={p.id} />
                    <input type="hidden" name="instrumen_id" value={instrumen.id} />
                    <input type="hidden" name="urutan" value={p.urutan} />
                    <input type="hidden" name="arah" value="turun" />
                    <button className="btn btn-ghost !px-2 !py-1 text-xs">↓ Turun</button>
                  </form>
                  <form action={hapusPertanyaan}>
                    <input type="hidden" name="id" value={p.id} />
                    <button className="btn btn-danger !px-2 !py-1 text-xs">Hapus pertanyaan</button>
                  </form>
                </div>
              </>
            )}

            <div>
              <p className="label">Opsi jawaban</p>
              <ul className="divide-y divide-line">
                {p.opsi_jawaban.map((o) => (
                  <li key={o.id} className="py-2">
                    {terkunci ? (
                      <p className="text-sm text-ink">
                        {o.label} <span className="text-xs text-muted">· skor {o.skor}</span>
                      </p>
                    ) : (
                      <form action={simpanOpsi} className="flex flex-wrap items-center gap-2">
                        <input type="hidden" name="id" value={o.id} />
                        <input name="label" defaultValue={o.label} className="input flex-1" />
                        <input
                          name="skor"
                          type="number"
                          min={0}
                          defaultValue={o.skor}
                          className="input w-20"
                          aria-label="Skor"
                        />
                        <button className="btn btn-ghost !px-2 !py-1 text-xs">Simpan</button>
                      </form>
                    )}
                    {!terkunci && (
                      <form action={hapusOpsi} className="mt-1">
                        <input type="hidden" name="id" value={o.id} />
                        <button className="text-xs text-err hover:underline">Hapus opsi</button>
                      </form>
                    )}
                  </li>
                ))}
                {p.opsi_jawaban.length === 0 && (
                  <li className="py-2 text-sm text-muted">Belum ada opsi.</li>
                )}
              </ul>

              {!terkunci && (
                <form action={tambahOpsi} className="mt-3 flex flex-wrap items-center gap-2">
                  <input type="hidden" name="pertanyaan_id" value={p.id} />
                  <input name="label" placeholder="Label opsi baru" className="input flex-1" required />
                  <input name="skor" type="number" min={0} defaultValue={0} className="input w-20" aria-label="Skor" />
                  <button className="btn btn-ghost">Tambah opsi</button>
                </form>
              )}
            </div>
          </div>
        </details>
      ))}

      {!terkunci && (
        <form action={tambahPertanyaan} className="card grid gap-3 md:grid-cols-2">
          <input type="hidden" name="instrumen_id" value={instrumen.id} />
          <h2 className="text-lg font-bold md:col-span-2">Tambah pertanyaan</h2>
          <label>
            <span className="label">Kode soal</span>
            <input name="kode_soal" placeholder="Q72" className="input" required />
          </label>
          <label>
            <span className="label">Nomor tampil</span>
            <input name="nomor_tampil" type="number" defaultValue={daftar.length + 1} className="input" />
          </label>
          <label className="md:col-span-2">
            <span className="label">Teks pertanyaan</span>
            <textarea name="teks" rows={2} className="input" required />
          </label>
          <label>
            <span className="label">Tipe</span>
            <select name="tipe" className="input" defaultValue="pilihan">
              <option value="pilihan">Pilihan</option>
              <option value="likert">Likert</option>
              <option value="wilayah">Wilayah</option>
            </select>
          </label>
          <label>
            <span className="label">Peran</span>
            <select name="peran" className="input" defaultValue="dimensi">
              {Object.entries(PERAN_LABEL).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="label">Dimensi</span>
            <select name="dimensi" className="input" defaultValue="pra">
              <option value="pra">Pra membaca</option>
              <option value="saat">Saat membaca</option>
              <option value="pasca">Pasca membaca</option>
            </select>
          </label>
          <label>
            <span className="label">Skala maksimum</span>
            <input name="skala_max" type="number" defaultValue={4} min={1} className="input" />
          </label>
          <label className="md:col-span-2">
            <span className="label">Opsi (satu per baris: label | skor)</span>
            <textarea
              name="opsi"
              rows={4}
              className="input"
              placeholder={"Sangat setuju | 4\nSetuju | 3\nTidak setuju | 2\nSangat tidak setuju | 1"}
            />
          </label>
          <div className="flex items-center gap-4 text-sm text-ink md:col-span-2">
            <label className="flex items-center gap-2">
              <input type="checkbox" name="wajib" defaultChecked className="h-4 w-4 accent-brand" />
              Wajib dijawab
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="is_reverse" className="h-4 w-4 accent-brand" />
              Skor dibalik
            </label>
          </div>
          <div className="md:col-span-2">
            <button className="btn btn-primary">Tambah pertanyaan</button>
          </div>
        </form>
      )}
    </div>
  );
}
