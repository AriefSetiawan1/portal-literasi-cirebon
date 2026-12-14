"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { kirimSurvei, type JawabanKirim } from "./actions";
import type { Pertanyaan, Wilayah } from "@/lib/types";

const KUNCI_DRAFT = "survei-tkm-draft-v1";

type Jawab = Record<string, { opsi_id?: string; nilai_wilayah?: string }>;

type Bagian = { kunci: string; judul: string; ket: string; filter: (p: Pertanyaan) => boolean };

const BAGIAN: Bagian[] = [
  {
    kunci: "penyaring",
    judul: "Kelayakan responden",
    ket: "Dua pertanyaan ini menentukan apakah survei dilanjutkan.",
    filter: (p) => p.peran === "penyaring",
  },
  {
    kunci: "demografi",
    judul: "Data diri",
    ket: "Dipakai hanya untuk pengelompokan statistik. Tidak ada nama, NIK, atau kontak.",
    filter: (p) => p.peran === "demografi",
  },
  {
    kunci: "inti",
    judul: "Kebiasaan membaca",
    ket: "Durasi, frekuensi, dan jumlah bahan bacaan.",
    filter: (p) => p.peran === "indikator_inti",
  },
  {
    kunci: "pra",
    judul: "Pra Membaca",
    ket: "32 pernyataan tentang kebiasaan sebelum membaca.",
    filter: (p) => p.dimensi === "pra",
  },
  {
    kunci: "saat",
    judul: "Saat Membaca",
    ket: "16 pernyataan tentang perilaku ketika membaca.",
    filter: (p) => p.dimensi === "saat",
  },
  {
    kunci: "pasca",
    judul: "Pasca Membaca",
    ket: "10 pernyataan tentang tindak lanjut setelah membaca.",
    filter: (p) => p.dimensi === "pasca",
  },
];

export default function SurveiForm({
  instrumenId,
  namaPeriode,
  pertanyaan,
  kecamatan,
  kabupaten,
}: {
  instrumenId: string;
  namaPeriode: string;
  pertanyaan: Pertanyaan[];
  kecamatan: Wilayah[];
  kabupaten: Wilayah[];
}) {
  const [cek, setCek] = useState(false);
  const [setuju, setSetuju] = useState(false);
  const [langkah, setLangkah] = useState(0);
  const [jawab, setJawab] = useState<Jawab>({});
  const [pesan, setPesan] = useState<string | null>(null);
  const [selesai, setSelesai] = useState(false);
  const [pending, mulai] = useTransition();

  const bagian = useMemo(
    () =>
      BAGIAN.map((b) => ({ ...b, daftar: pertanyaan.filter(b.filter) })).filter(
        (b) => b.daftar.length > 0,
      ),
    [pertanyaan],
  );

  const total = pertanyaan.filter((p) => p.wajib).length;
  const terjawab = pertanyaan.filter(
    (p) => p.wajib && (jawab[p.kode_soal]?.opsi_id || jawab[p.kode_soal]?.nilai_wilayah),
  ).length;

  const gugur = useMemo(() => {
    const penyaring = pertanyaan.filter((p) => p.peran === "penyaring");
    return penyaring.some((p) => {
      const oid = jawab[p.kode_soal]?.opsi_id;
      if (!oid) return false;
      const opsi = p.opsi_jawaban.find((o) => o.id === oid);
      return opsi?.skor === 0;
    });
  }, [jawab, pertanyaan]);

  useEffect(() => {
    try {
      const simpan = sessionStorage.getItem(KUNCI_DRAFT);
      if (simpan) setJawab(JSON.parse(simpan));
    } catch {}
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(KUNCI_DRAFT, JSON.stringify(jawab));
    } catch {}
  }, [jawab]);

  const pilih = (kode: string, opsi_id: string) =>
    setJawab((j) => ({ ...j, [kode]: { opsi_id } }));

  const pilihWilayah = (kode: string, nilai_wilayah: string) =>
    setJawab((j) => ({ ...j, [kode]: { nilai_wilayah } }));

  const aktif = bagian[langkah];
  const lengkapBagian = aktif
    ? aktif.daftar.every(
        (p) => !p.wajib || jawab[p.kode_soal]?.opsi_id || jawab[p.kode_soal]?.nilai_wilayah,
      )
    : false;

  function kirim() {
    const daftar: JawabanKirim[] = pertanyaan
      .map((p): JawabanKirim | null => {
        const j = jawab[p.kode_soal];
        if (!j) return null;
        if (p.tipe === "wilayah")
          return j.nilai_wilayah
            ? { kode_soal: p.kode_soal, nilai_wilayah: j.nilai_wilayah }
            : null;
        return j.opsi_id ? { kode_soal: p.kode_soal, opsi_id: j.opsi_id } : null;
      })
      .filter((x): x is JawabanKirim => x !== null);

    mulai(async () => {
      const hasil = await kirimSurvei(instrumenId, daftar);
      if (hasil.ok) {
        sessionStorage.removeItem(KUNCI_DRAFT);
        setSelesai(true);
      } else {
        setPesan(hasil.error);
      }
    });
  }

  if (!setuju) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <p className="text-xs uppercase tracking-[0.2em] text-indigo-400">{namaPeriode}</p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight">Survei Tingkat Kegemaran Membaca</h1>
        <div className="card mt-6 space-y-4 text-sm leading-relaxed text-slate-400">
          <p>
            Survei ini mengukur tingkat kegemaran membaca masyarakat Kabupaten Cirebon. Terdiri atas{" "}
            <strong className="text-slate-200">{total} pertanyaan wajib</strong>, dibagi per bagian,
            perkiraan 10–15 menit.
          </p>
          <ul className="space-y-1.5 text-xs">
            <li>· Tidak ada akun. Tidak ada nama, NIK, nomor telepon, atau email.</li>
            <li>· Jawaban disimpan anonim dan hanya ditampilkan sebagai agregat.</li>
            <li>· Hasil bukan angka resmi Perpusnas.</li>
            <li>· Dua pertanyaan awal menentukan kelayakan; jika tidak memenuhi, survei berhenti.</li>
          </ul>
        </div>
        <label className="mt-6 flex cursor-pointer items-start gap-3 text-sm text-ink">
          <input
            type="checkbox"
            checked={cek}
            onChange={(e) => setCek(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-brand"
          />
          <span>Saya sudah membaca ketentuan di atas dan bersedia mengisi survei ini.</span>
        </label>
        <button
          onClick={() => setSetuju(true)}
          className="btn btn-primary mt-6"
          disabled={!cek}
        >
          Mulai mengisi
        </button>
        {!cek && <p className="mt-2 text-xs text-muted">Centang pernyataan di atas untuk mulai.</p>}
      </div>
    );
  }

  if (selesai) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-ok-tint text-lg font-bold text-ok">
          ✓
        </div>
        <h1 className="mt-5 text-2xl font-bold">Terima kasih</h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-400">
          Jawaban Anda tersimpan. Hasilnya masuk ke perhitungan TKM Hasil Survei Portal setelah
          dinyatakan valid. Satu orang boleh ikut lebih dari sekali.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            className="btn btn-primary"
            onClick={() => {
              try {
                sessionStorage.removeItem(KUNCI_DRAFT);
              } catch {}
              setJawab({});
              setLangkah(0);
              setCek(false);
              setSetuju(false);
              setSelesai(false);
              window.scrollTo({ top: 0 });
            }}
          >
            Isi survei lagi
          </button>
          <Link href="/dashboard" className="btn btn-ghost">
            Lihat dashboard
          </Link>
          <Link href="/" className="btn btn-ghost">
            Beranda
          </Link>
        </div>
      </div>
    );
  }

  if (gugur) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <h1 className="text-2xl font-semibold">Survei tidak dilanjutkan</h1>
        <div className="card mt-5">
          <p className="text-sm leading-relaxed text-slate-300">
            Berdasarkan jawaban Anda pada pertanyaan penyaring, Anda belum memenuhi kriteria
            responden survei ini (usia 15 tahun atau lebih dan membaca dalam 3 bulan terakhir).
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Jawaban tidak masuk ke perhitungan skor. Terima kasih atas waktunya.
          </p>
        </div>
        <Link href="/" className="btn-ghost mt-6">
          Kembali ke beranda
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-indigo-400">{namaPeriode}</p>
          <h1 className="mt-2 text-xl font-semibold tracking-tight">{aktif?.judul}</h1>
        </div>
        <p className="shrink-0 text-xs tabular-nums text-slate-500">
          {terjawab}/{total}
        </p>
      </div>

      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full rounded-full bg-indigo-500 transition-all"
          style={{ width: `${(terjawab / Math.max(1, total)) * 100}%` }}
        />
      </div>
      <p className="mt-2 text-xs text-slate-500">{aktif?.ket}</p>

      <div className="mt-6 space-y-3">
        {aktif?.daftar.map((p) => (
          <div key={p.id} className="card !p-4">
            <p className="text-sm leading-relaxed text-slate-200">
              <span className="mr-2 text-xs tabular-nums text-slate-600">
                {p.nomor_tampil}.
              </span>
              {p.teks}
            </p>

            {p.tipe === "wilayah" ? (
              <select
                className="input mt-3"
                value={jawab[p.kode_soal]?.nilai_wilayah ?? ""}
                onChange={(e) => pilihWilayah(p.kode_soal, e.target.value)}
              >
                <option value="">Pilih kecamatan</option>
                {kabupaten.map((k) => (
                  <optgroup key={k.id} label={k.nama}>
                    {kecamatan
                      .filter((c) => c.parent_id === k.id)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nama}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            ) : (
              <div className="mt-3 grid gap-1.5">
                {p.opsi_jawaban.map((o) => {
                  const dipilih = jawab[p.kode_soal]?.opsi_id === o.id;
                  return (
                    <label
                      key={o.id}
                      className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm transition ${
                        dipilih
                          ? "border-indigo-600 bg-indigo-950/40 text-slate-100"
                          : "border-slate-800 text-slate-400 hover:border-slate-700"
                      }`}
                    >
                      <input
                        type="radio"
                        name={p.kode_soal}
                        checked={dipilih}
                        onChange={() => pilih(p.kode_soal, o.id)}
                        className="h-3.5 w-3.5 accent-indigo-500"
                      />
                      {o.label}
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>

      {pesan && (
        <p className="mt-4 rounded-lg border border-red-900 bg-red-950/40 px-3 py-2 text-xs text-red-200">
          {pesan}
        </p>
      )}

      <div className="sticky bottom-0 mt-6 flex items-center justify-between gap-3 border-t border-slate-800 bg-slate-950/90 py-3 backdrop-blur">
        <button
          className="btn-ghost"
          onClick={() => setLangkah((l) => Math.max(0, l - 1))}
          disabled={langkah === 0}
        >
          Sebelumnya
        </button>

        <p className="text-xs text-slate-500">
          Bagian {langkah + 1} dari {bagian.length}
        </p>

        {langkah < bagian.length - 1 ? (
          <button
            className="btn-primary"
            onClick={() => setLangkah((l) => l + 1)}
            disabled={!lengkapBagian}
          >
            Lanjut
          </button>
        ) : (
          <button className="btn-primary" onClick={kirim} disabled={pending || terjawab < total}>
            {pending ? "Mengirim…" : "Kirim jawaban"}
          </button>
        )}
      </div>
    </div>
  );
}
