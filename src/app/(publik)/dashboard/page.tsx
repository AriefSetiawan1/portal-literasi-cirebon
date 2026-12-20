import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { angka, KATEGORI_KELAS, type Ringkasan, type Wilayah } from "@/lib/types";


type SP = Promise<Record<string, string | string[] | undefined>>;

const satu = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || "";

export default async function DashboardPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const kecamatan = satu(sp.kecamatan);
  const usia = satu(sp.usia);
  const jk = satu(sp.jk);
  const pendidikan = satu(sp.pendidikan);
  const pekerjaan = satu(sp.pekerjaan);

  const supabase = await createClient();

  const [{ data: ringkasRaw }, { data: wilayahRaw }, { data: pertanyaanRaw }, { data: publikasi }] = await Promise.all([
    supabase.rpc("tkm_ringkasan", {
      p_periode: null,
      p_kabupaten: null,
      p_kecamatan: kecamatan || null,
      p_usia: usia || null,
      p_jenis_kelamin: jk || null,
      p_pendidikan: pendidikan || null,
      p_pekerjaan: pekerjaan || null,
    }),
    supabase.from("wilayah").select("id, nama, parent_id, tipe").order("nama"),
    supabase
      .from("pertanyaan")
      .select("kunci, opsi_jawaban(label, urutan)")
      .eq("peran", "demografi")
      .not("kunci", "is", null),
    supabase.from("publikasi_tkm").select("tampil_publik").eq("id", true).maybeSingle(),
  ]);

  const tampil = Boolean(publikasi?.tampil_publik);
  if (!tampil) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Dashboard TKM</h1>
          </div>
          <Link href="/survei" className="btn-ghost text-xs">
            Isi survei
          </Link>
        </div>
        <div className="card mt-6">
          <p className="text-sm text-slate-300">Nilai TKM belum ditampilkan.</p>
          <p className="mt-1 text-xs text-slate-500">
            Menunggu persetujuan admin untuk ditampilkan ke publik.
          </p>
        </div>
      </div>
    );
  }

  const r = (ringkasRaw?.[0] as Ringkasan) ?? null;
  const wilayah = (wilayahRaw ?? []) as (Wilayah & { tipe: string })[];
  const kabupaten = wilayah.filter((w) => w.tipe === "kabupaten_kota");
  const kec = wilayah.filter((w) => w.tipe === "kecamatan");

  type PRow = { kunci: string; opsi_jawaban: { label: string; urutan: number }[] };
  const opsiUntuk = (kunci: string) => {
    const p = ((pertanyaanRaw ?? []) as PRow[]).find((x) => x.kunci === kunci);
    return (p?.opsi_jawaban ?? []).sort((a, b) => a.urutan - b.urutan);
  };

  const adaData = !!r && r.n > 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard TKM</h1>
        </div>
        <Link href="/survei" className="btn-ghost text-xs">
          Isi survei
        </Link>
      </div>

      <form className="card mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <label className="label" htmlFor="kecamatan">
            Kecamatan
          </label>
          <select id="kecamatan" name="kecamatan" defaultValue={kecamatan} className="input">
            <option value="">Semua kecamatan</option>
            {kabupaten.map((k) => (
              <optgroup key={k.id} label={k.nama}>
                {kec
                  .filter((c) => c.parent_id === k.id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nama}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="usia">
            Kelompok usia
          </label>
          <select id="usia" name="usia" defaultValue={usia} className="input">
            <option value="">Semua</option>
            {opsiUntuk("usia").map((o) => (
              <option key={o.label} value={o.label}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="jk">
            Jenis kelamin
          </label>
          <select id="jk" name="jk" defaultValue={jk} className="input">
            <option value="">Semua</option>
            {opsiUntuk("jenis_kelamin").map((o) => (
              <option key={o.label} value={o.label}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="pendidikan">
            Pendidikan
          </label>
          <select id="pendidikan" name="pendidikan" defaultValue={pendidikan} className="input">
            <option value="">Semua</option>
            {opsiUntuk("pendidikan").map((o) => (
              <option key={o.label} value={o.label}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2 lg:col-span-4">
          <label className="label" htmlFor="pekerjaan">
            Pekerjaan
          </label>
          <select id="pekerjaan" name="pekerjaan" defaultValue={pekerjaan} className="input">
            <option value="">Semua</option>
            {opsiUntuk("pekerjaan").map((o) => (
              <option key={o.label} value={o.label}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end">
          <button className="btn-primary w-full">Terapkan</button>
        </div>
      </form>

      {!adaData ? (
        <div className="card mt-6">
          <p className="text-sm text-slate-300">Data belum tersedia untuk filter ini.</p>
          <p className="mt-1 text-xs text-slate-500">
            Nilai tidak ditampilkan sampai ada minimal satu respons valid yang lolos pertanyaan
            penyaring.
          </p>
        </div>
      ) : (
        <>
          {r.label && (
            <p className="mt-4 rounded-lg border border-amber-900/60 bg-amber-950/30 px-3 py-2 text-xs text-amber-200">
              {r.label}. Gunakan angka ini sebagai indikasi awal, bukan kesimpulan.
            </p>
          )}

          <div className="mt-6 grid gap-4 md:grid-cols-4">
            <div className="card md:col-span-2">
              <p className="label">Nilai TKM</p>
              <div className="flex items-baseline gap-3">
                <p className="text-5xl font-semibold tabular-nums">{angka(r.tkm)}</p>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs ring-1 ${
                    KATEGORI_KELAS[r.kategori ?? ""] ?? "ring-slate-700 text-slate-300"
                  }`}
                >
                  {r.kategori ?? "—"}
                </span>
              </div>
              <p className="mt-3 text-xs text-slate-500">
                skala 0–100
              </p>
            </div>
            <div className="card">
              <p className="label">IPM</p>
              <p className="text-3xl font-semibold tabular-nums">{angka(r.ipm)}</p>
              <p className="mt-2 text-xs text-slate-500">Indeks Perilaku Membaca</p>
            </div>
            <div className="card">
              <p className="label">Sumber data</p>
              <p className="text-xs leading-relaxed text-slate-400">
                Kuesioner portal · 71 soal · dihitung otomatis dari respons valid.
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {(
              [
                ["Pra Membaca", r.nilai_pra, "32 item"],
                ["Saat Membaca", r.nilai_saat, "16 item"],
                ["Pasca Membaca", r.nilai_pasca, "10 item"],
              ] as [string, number | null, string][]
            ).map(([label, nilai, ket]) => (
              <div key={label} className="card">
                <p className="label">{label}</p>
                <p className="text-3xl font-semibold tabular-nums">{angka(nilai)}</p>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-indigo-500"
                    style={{ width: `${Math.min(100, nilai ?? 0)}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-slate-500">{ket}</p>
              </div>
            ))}
          </div>
        </>
      )}

      <p className="mt-8 text-xs leading-relaxed text-slate-600">
        Angka dihitung dari respons yang lolos pertanyaan penyaring (usia 15+ dan membaca dalam 3
        bulan terakhir) dan mengisi seluruh pertanyaan wajib. Hasil per kelompok dengan n kurang
        dari 30 diberi label sampel terbatas.
      </p>
    </div>
  );
}
