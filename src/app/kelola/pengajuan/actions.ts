"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function ajukanData(formData: FormData) {
  // Pengajuan di sini khusus taman baca; kegiatan dikelola langsung di /kelola/kegiatan.
  const tipe = "taman_baca";
  const targetId = String(formData.get("target_id") ?? "") || null;
  const nama = String(formData.get("nama") ?? "").trim();

  if (!nama) {
    redirect("/kelola/pengajuan?pesan=" + encodeURIComponent("Nama wajib diisi."));
  }

  const payload: Record<string, unknown> = {
    nama,
    alamat: String(formData.get("alamat") ?? "").trim() || null,
    kecamatan_id: String(formData.get("kecamatan_id") ?? "") || null,
    lat: String(formData.get("lat") ?? "").trim() || null,
    lng: String(formData.get("lng") ?? "").trim() || null,
    deskripsi: String(formData.get("deskripsi") ?? "").trim() || null,
  };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { error } = await supabase.from("pengajuan").insert({
    pengelola_id: user.id,
    tipe,
    target_id: targetId,
    payload,
  });

  revalidatePath("/kelola/pengajuan");
  redirect(
    "/kelola/pengajuan?pesan=" +
      encodeURIComponent(error ? error.message : "Pengajuan terkirim, menunggu verifikasi admin."),
  );
}
