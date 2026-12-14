"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { wajibAdmin } from "@/lib/auth";

const TIPE = ["pilihan", "likert", "wilayah"] as const;
const PERAN = ["penyaring", "demografi", "indikator_inti", "dimensi"] as const;

function kembali(pesan: string): never {
  redirect(`/admin/instrumen?pesan=${encodeURIComponent(pesan)}`);
}

function angka(v: FormDataEntryValue | null, def = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : def;
}

/** peran 'dimensi' wajib punya dimensi, peran lain wajib null (constraint DB). */
function pecahPeran(peran: string, dimensi: string) {
  if (peran === "dimensi") return { peran, dimensi: dimensi || "pra" };
  return { peran, dimensi: null };
}

export async function tambahPertanyaan(formData: FormData) {
  await wajibAdmin();
  const supabase = await createClient();

  const instrumenId = String(formData.get("instrumen_id") ?? "");
  const teks = String(formData.get("teks") ?? "").trim();
  const kode = String(formData.get("kode_soal") ?? "").trim().toUpperCase();
  const tipe = String(formData.get("tipe") ?? "pilihan");
  const peran = String(formData.get("peran") ?? "dimensi");
  const opsi = String(formData.get("opsi") ?? "");

  if (!instrumenId || !teks || !kode) kembali("Kode soal dan teks wajib diisi.");
  if (!TIPE.includes(tipe as never) || !PERAN.includes(peran as never)) kembali("Tipe/peran tidak dikenal.");

  const { data: terakhir } = await supabase
    .from("pertanyaan")
    .select("urutan")
    .eq("instrumen_id", instrumenId)
    .order("urutan", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: baru, error } = await supabase
    .from("pertanyaan")
    .insert({
      instrumen_id: instrumenId,
      kode_soal: kode,
      nomor_tampil: angka(formData.get("nomor_tampil"), 0),
      teks,
      tipe,
      ...pecahPeran(peran, String(formData.get("dimensi") ?? "")),
      is_reverse: formData.get("is_reverse") === "on",
      wajib: formData.get("wajib") === "on",
      skala_max: angka(formData.get("skala_max"), 4),
      urutan: (terakhir?.urutan ?? 0) + 1,
    })
    .select("id")
    .single();

  if (error || !baru) kembali(error?.message ?? "Gagal menambah pertanyaan.");

  const baris = opsi
    .split("\n")
    .map((b) => b.trim())
    .filter(Boolean)
    .map((b, i) => {
      const [label, skor] = b.split("|");
      return { pertanyaan_id: baru.id, label: label.trim(), skor: Number(skor ?? 0) || 0, urutan: i + 1 };
    });

  if (baris.length) {
    const { error: e2 } = await supabase.from("opsi_jawaban").insert(baris);
    if (e2) kembali(e2.message);
  }

  revalidatePath("/admin/instrumen");
  kembali(`Pertanyaan ${kode} ditambahkan.`);
}

export async function simpanPertanyaan(formData: FormData) {
  await wajibAdmin();
  const supabase = await createClient();
  const id = String(formData.get("id") ?? "");
  const teks = String(formData.get("teks") ?? "").trim();
  const tipe = String(formData.get("tipe") ?? "pilihan");
  const peran = String(formData.get("peran") ?? "dimensi");

  if (!id || !teks) kembali("Teks pertanyaan wajib diisi.");

  const { error } = await supabase
    .from("pertanyaan")
    .update({
      teks,
      tipe,
      ...pecahPeran(peran, String(formData.get("dimensi") ?? "")),
      is_reverse: formData.get("is_reverse") === "on",
      wajib: formData.get("wajib") === "on",
      nomor_tampil: angka(formData.get("nomor_tampil"), 0),
    })
    .eq("id", id);

  if (error) kembali(error.message);
  revalidatePath("/admin/instrumen");
  kembali("Pertanyaan disimpan.");
}

export async function hapusPertanyaan(formData: FormData) {
  await wajibAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("pertanyaan").delete().eq("id", String(formData.get("id") ?? ""));
  if (error) kembali(error.message);
  revalidatePath("/admin/instrumen");
  kembali("Pertanyaan dihapus.");
}

export async function geserPertanyaan(formData: FormData) {
  await wajibAdmin();
  const supabase = await createClient();
  const id = String(formData.get("id") ?? "");
  const arah = String(formData.get("arah") ?? "naik");
  const urutan = angka(formData.get("urutan"));

  const { data: tetangga } = await supabase
    .from("pertanyaan")
    .select("id, urutan")
    .eq("instrumen_id", String(formData.get("instrumen_id") ?? ""))
    .lt("urutan", urutan)
    .order("urutan", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: bawah } = arah === "turun"
    ? await supabase
        .from("pertanyaan")
        .select("id, urutan")
        .eq("instrumen_id", String(formData.get("instrumen_id") ?? ""))
        .gt("urutan", urutan)
        .order("urutan")
        .limit(1)
        .maybeSingle()
    : { data: null };

  const t = arah === "turun" ? bawah : tetangga;
  if (!t) kembali("Sudah di ujung urutan.");

  // urutan unik per instrumen → pakai nilai sementara.
  await supabase.from("pertanyaan").update({ urutan: -1 }).eq("id", id);
  await supabase.from("pertanyaan").update({ urutan }).eq("id", t.id);
  const { error } = await supabase.from("pertanyaan").update({ urutan: t.urutan }).eq("id", id);
  if (error) kembali(error.message);
  revalidatePath("/admin/instrumen");
  kembali("Urutan diperbarui.");
}

export async function simpanOpsi(formData: FormData) {
  await wajibAdmin();
  const supabase = await createClient();
  const id = String(formData.get("id") ?? "");
  const label = String(formData.get("label") ?? "").trim();
  if (!id || !label) kembali("Label opsi wajib diisi.");

  const { error } = await supabase
    .from("opsi_jawaban")
    .update({ label, skor: angka(formData.get("skor")) })
    .eq("id", id);

  if (error) kembali(error.message);
  revalidatePath("/admin/instrumen");
  kembali("Opsi disimpan.");
}

export async function tambahOpsi(formData: FormData) {
  await wajibAdmin();
  const supabase = await createClient();
  const pertanyaanId = String(formData.get("pertanyaan_id") ?? "");
  const label = String(formData.get("label") ?? "").trim();
  if (!pertanyaanId || !label) kembali("Label opsi wajib diisi.");

  const { data: terakhir } = await supabase
    .from("opsi_jawaban")
    .select("urutan")
    .eq("pertanyaan_id", pertanyaanId)
    .order("urutan", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { error } = await supabase.from("opsi_jawaban").insert({
    pertanyaan_id: pertanyaanId,
    label,
    skor: angka(formData.get("skor")),
    urutan: (terakhir?.urutan ?? 0) + 1,
  });

  if (error) kembali(error.message);
  revalidatePath("/admin/instrumen");
  kembali("Opsi ditambahkan.");
}

export async function hapusOpsi(formData: FormData) {
  await wajibAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("opsi_jawaban").delete().eq("id", String(formData.get("id") ?? ""));
  if (error) kembali(error.message);
  revalidatePath("/admin/instrumen");
  kembali("Opsi dihapus.");
}

export async function batalkanVersi(formData: FormData) {
  await wajibAdmin();
  const supabase = await createClient();
  const { error } = await supabase.rpc("instrumen_batalkan", {
    p_instrumen: String(formData.get("instrumen_id") ?? ""),
  });
  if (error) kembali(error.message);
  revalidatePath("/admin/instrumen");
  kembali("Versi baru dibatalkan. Versi sebelumnya aktif lagi.");
}

export async function buatVersiBaru(formData: FormData) {
  await wajibAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("instrumen_klon", {
    p_instrumen: String(formData.get("instrumen_id") ?? ""),
  });
  if (error) kembali(error.message);
  revalidatePath("/admin/instrumen");
  kembali(`Versi baru dibuat (${String(data).slice(0, 8)}). Instrumen lama dinonaktifkan.`);
}
