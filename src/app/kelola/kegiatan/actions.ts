"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

function kembali(pesan?: string): never {
  redirect(
    pesan ? `/kelola/kegiatan?pesan=${encodeURIComponent(pesan)}` : "/kelola/kegiatan",
  );
}

// datetime-local tidak membawa zona waktu; data portal memakai WIB.
function isoWib(v: string) {
  if (!v) return null;
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v) ? `${v}:00+07:00` : v;
}

export async function simpanKegiatan(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const nama = String(formData.get("nama") ?? "").trim();
  const tamanBacaId = String(formData.get("taman_baca_id") ?? "");
  const mulai = isoWib(String(formData.get("mulai") ?? ""));
  const selesai = isoWib(String(formData.get("selesai") ?? ""));
  const deskripsi = String(formData.get("deskripsi") ?? "").trim() || null;

  if (!nama || !tamanBacaId) {
    kembali("Nama kegiatan dan taman baca wajib dipilih.");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const isi = {
    nama,
    taman_baca_id: tamanBacaId,
    mulai,
    selesai,
    deskripsi,
  };

  if (id) {
    const { data, error } = await supabase
      .from("kegiatan_literasi")
      .update(isi)
      .eq("id", id)
      .select("id");
    if (error) kembali(error.message);
    if (!data?.length) kembali("Kegiatan tidak ditemukan atau bukan milik taman baca yang Anda kelola.");
  } else {
    const { error } = await supabase.from("kegiatan_literasi").insert({
      ...isi,
      status_verifikasi: "terverifikasi",
      created_by: user.id,
    });
    if (error) kembali(error.message);
  }

  revalidatePath("/kelola/kegiatan");
  revalidatePath("/peta");
  kembali(id ? "Kegiatan diperbarui." : "Kegiatan diterbitkan.");
}

export async function hapusKegiatan(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("kegiatan_literasi")
    .delete()
    .eq("id", id)
    .select("id");
  if (error) kembali(error.message);
  if (!data?.length) kembali("Kegiatan tidak ditemukan atau bukan milik taman baca yang Anda kelola.");

  revalidatePath("/kelola/kegiatan");
  revalidatePath("/peta");
  kembali("Kegiatan dihapus.");
}
