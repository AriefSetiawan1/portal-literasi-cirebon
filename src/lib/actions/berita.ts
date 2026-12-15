"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const MAKS = 2 * 1024 * 1024;
const MIME = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

function kembali(ke: string, pesan?: string): never {
  redirect(pesan ? `${ke}?pesan=${encodeURIComponent(pesan)}` : ke);
}

export async function simpanBA(formData: FormData) {
  const ke = String(formData.get("ke") ?? "/admin/berita-acara");
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "draft");
  const judul = String(formData.get("judul") ?? "").trim();
  const tanggal = String(formData.get("tanggal_kegiatan") ?? "");
  const lokasi = String(formData.get("lokasi_teks") ?? "").trim();
  const uraian = String(formData.get("uraian") ?? "").trim();
  const peserta = String(formData.get("peserta") ?? "").trim() || null;
  const tamanBacaId = String(formData.get("taman_baca_id") ?? "") || null;

  if (!judul || !tanggal || !lokasi || !uraian) {
    kembali(ke, "Judul, tanggal, lokasi, dan uraian wajib diisi.");
  }

  if (ke.startsWith("/kelola") && !tamanBacaId) {
    kembali(ke, "Pilih taman baca terkait — pengelola wajib menautkan berita acara ke taman baca yang dikelola.");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const isi = {
    judul,
    tanggal_kegiatan: tanggal,
    lokasi_teks: lokasi,
    uraian,
    peserta,
    taman_baca_id: tamanBacaId,
    status,
    published_at: status === "terpublikasi" ? new Date().toISOString() : null,
  };

  let baId = id;
  if (id) {
    const { error } = await supabase.from("berita_acara").update(isi).eq("id", id);
    if (error) kembali(ke, error.message);
  } else {
    const { data, error } = await supabase
      .from("berita_acara")
      .insert({ ...isi, penulis_id: user.id })
      .select("id")
      .single();
    if (error) kembali(ke, error.message);
    baId = data.id;
  }

  const file = formData.get("lampiran");
  if (file instanceof File && file.size > 0) {
    if (file.size > MAKS) kembali(ke, "Lampiran melebihi 2 MB.");
    if (!MIME.includes(file.type)) kembali(ke, "Jenis lampiran tidak diizinkan.");

    const path = `${baId}/${crypto.randomUUID()}-${file.name.replace(/[^\w.\-]/g, "_")}`;
    const { error: upErr } = await supabase.storage
      .from("berita-acara")
      .upload(path, file, { contentType: file.type, upsert: false });
    if (upErr) kembali(ke, `Gagal mengunggah lampiran: ${upErr.message}`);

    await supabase.from("lampiran_berita_acara").insert({
      berita_acara_id: baId,
      path_storage: path,
      nama_file: file.name,
      mime: file.type,
      ukuran_byte: file.size,
    });
  }

  revalidatePath(ke);
  revalidatePath("/berita-acara");
  kembali(ke, id ? "Berita acara diperbarui." : "Berita acara dibuat.");
}

export async function ubahStatusBA(formData: FormData) {
  const ke = String(formData.get("ke") ?? "/admin/berita-acara");
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "draft");

  const supabase = await createClient();
  const { error } = await supabase
    .from("berita_acara")
    .update({
      status,
      published_at: status === "terpublikasi" ? new Date().toISOString() : null,
    })
    .eq("id", id);

  revalidatePath(ke);
  revalidatePath("/berita-acara");
  kembali(ke, error ? error.message : status === "terpublikasi" ? "Berita acara terbit." : "Ditarik ke draft.");
}

export async function hapusBA(formData: FormData) {
  const ke = String(formData.get("ke") ?? "/admin/berita-acara");
  const id = String(formData.get("id") ?? "");

  const supabase = await createClient();
  const { data: lampiran } = await supabase
    .from("lampiran_berita_acara")
    .select("path_storage")
    .eq("berita_acara_id", id);

  if (lampiran?.length) {
    await supabase.storage.from("berita-acara").remove(lampiran.map((l) => l.path_storage));
  }
  const { error } = await supabase.from("berita_acara").delete().eq("id", id);

  revalidatePath(ke);
  revalidatePath("/berita-acara");
  kembali(ke, error ? error.message : "Berita acara dihapus.");
}
