"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function tandaiRespons(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  const catatan = String(formData.get("catatan") ?? "").trim() || null;

  const supabase = await createClient();
  const { error } = await supabase
    .from("respons_survei")
    .update({ status, catatan_admin: catatan })
    .eq("id", id);

  revalidatePath("/admin/respons");
  redirect(
    `/admin/respons?pesan=${encodeURIComponent(error ? error.message : "Status respons diperbarui.")}`,
  );
}
