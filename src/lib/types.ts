export type Opsi = { id: string; label: string; skor: number; urutan: number };

export type Pertanyaan = {
  id: string;
  kode_soal: string;
  nomor_tampil: number;
  teks: string;
  tipe: "pilihan" | "likert" | "wilayah";
  peran: "penyaring" | "demografi" | "indikator_inti" | "dimensi";
  dimensi: "pra" | "saat" | "pasca" | null;
  is_reverse: boolean;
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

export const KATEGORI_KELAS: Record<string, string> = {
  "Sangat Rendah": "bg-err-tint text-err ring-err/30",
  Rendah: "bg-accent-tint text-accent-dark ring-accent/50",
  Sedang: "bg-warn-tint text-warn ring-warn/30",
  Tinggi: "bg-lime-100 text-lime-800 ring-lime-300",
  "Sangat Tinggi": "bg-ok-tint text-ok ring-ok/30",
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
