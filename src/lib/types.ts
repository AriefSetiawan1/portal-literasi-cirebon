export type Opsi = { id: string; label: string; skor: number; urutan: number };

export type Pertanyaan = {
  id: string;
  kode_soal: string;
  nomor_tampil: number;
  teks: string;
  tipe: "pilihan" | "likert" | "wilayah";
  peran: "penyaring" | "demografi" | "indikator_inti" | "dimensi";
  dimensi: "pra" | "saat" | "pasca" | null;
  wajib: boolean;
  urutan: number;
  opsi_jawaban: Opsi[];
};

export type Ringkasan = {
  n: number;
  tkm: number | null;
  nilai_pra: number | null;
  nilai_saat: number | null;
  nilai_pasca: number | null;
  ipm: number | null;
  kategori: string | null;
  label: string | null;
};

export type Wilayah = { id: string; nama: string; parent_id: string | null };

export const KATEGORI_WARNA: Record<string, string> = {
  "Sangat Rendah": "#7f1d1d",
  Rendah: "#ea580c",
  Sedang: "#eab308",
  Tinggi: "#65a30d",
  "Sangat Tinggi": "#15803d",
};

export const KATEGORI_KELAS: Record<string, string> = {
  "Sangat Rendah": "bg-red-900/40 text-red-200 ring-red-800",
  Rendah: "bg-orange-900/40 text-orange-200 ring-orange-800",
  Sedang: "bg-yellow-900/30 text-yellow-200 ring-yellow-800",
  Tinggi: "bg-lime-900/30 text-lime-200 ring-lime-800",
  "Sangat Tinggi": "bg-emerald-900/40 text-emerald-200 ring-emerald-800",
};

export function angka(v: number | null | undefined, digit = 2) {
  return v === null || v === undefined ? "—" : v.toFixed(digit).replace(".", ",");
}

export function tanggal(v: string | null | undefined) {
  if (!v) return "—";
  return new Date(v).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
