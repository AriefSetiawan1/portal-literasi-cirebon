"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function simpanTB(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const nama = String(formData.get("nama") ?? "").trim();
  if (!nama) redirect("/admin/taman-baca?pesan=" + encodeURIComponent("Nama wajib diisi."));

  const isi = {
    nama,
    alamat: String(formData.get("alamat") ?? "").trim() || null,
    kecamatan_id: String(formData.get("kecamatan_id") ?? "") || null,
    lat: Number(formData.get("lat")) || null,
    lng: Number(formData.get("lng")) || null,
    deskripsi: String(formData.get("deskripsi") ?? "").trim() || null,
    status_verifikasi: String(formData.get("status_verifikasi") ?? "menunggu"),
  };

  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("taman_baca").update(isi).eq("id", id)
    : await supabase.from("taman_baca").insert(isi);

  revalidatePath("/admin/taman-baca");
  revalidatePath("/peta");
  redirect(
    "/admin/taman-baca?pesan=" + encodeURIComponent(error ? error.message : "Data tersimpan."),
  );
}

export async function verifikasiTB(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "terverifikasi");

  const supabase = await createClient();
  const { error } = await supabase
    .from("taman_baca")
    .update({ status_verifikasi: status })
    .eq("id", id);

  revalidatePath("/admin/taman-baca");
  revalidatePath("/peta");
  redirect(
    "/admin/taman-baca?pesan=" + encodeURIComponent(error ? error.message : "Status diperbarui."),
  );
}
