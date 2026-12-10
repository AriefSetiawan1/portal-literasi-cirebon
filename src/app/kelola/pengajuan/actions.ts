"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function ajukanData(formData: FormData) {
  const tipe = String(formData.get("tipe") ?? "taman_baca");
  const targetId = String(formData.get("target_id") ?? "") || null;
  const nama = String(formData.get("nama") ?? "").trim();

  if (!nama) {
    redirect("/kelola/pengajuan?pesan=" + encodeURIComponent("Nama wajib diisi."));
  }

  const payload: Record<string, unknown> =
    tipe === "taman_baca"
      ? {
          nama,
          alamat: String(formData.get("alamat") ?? "").trim() || null,
          kecamatan_id: String(formData.get("kecamatan_id") ?? "") || null,
          lat: String(formData.get("lat") ?? "").trim() || null,
          lng: String(formData.get("lng") ?? "").trim() || null,
          deskripsi: String(formData.get("deskripsi") ?? "").trim() || null,
        }
      : {
          taman_baca_id: String(formData.get("taman_baca_id") ?? "") || null,
          nama,
          mulai: String(formData.get("mulai") ?? "") || null,
          selesai: String(formData.get("selesai") ?? "") || null,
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
