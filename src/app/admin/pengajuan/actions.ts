"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function putuskanPengajuan(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const aksi = String(formData.get("aksi") ?? "");
  const catatan = String(formData.get("catatan") ?? "").trim() || null;

  const supabase = await createClient();
  const { error } = await supabase.rpc("review_pengajuan", {
    p_id: id,
    p_aksi: aksi,
    p_catatan: catatan,
  });

  revalidatePath("/admin/pengajuan");
  revalidatePath("/admin");
  revalidatePath("/peta");
  redirect(
    `/admin/pengajuan?pesan=${encodeURIComponent(error ? error.message : "Pengajuan diproses.")}`,
  );
}
