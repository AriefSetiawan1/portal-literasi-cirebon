"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function aturPublikasi(formData: FormData) {
  const tampil = formData.get("tampil") === "1";
  const supabase = await createClient();
  const { error } = await supabase.rpc("atur_publikasi_tkm", { p_tampil: tampil });
  if (error) redirect(`/admin?galat=${encodeURIComponent(error.message)}`);

  for (const path of ["/admin", "/", "/dashboard", "/peta"]) revalidatePath(path);
  redirect("/admin?pesan=1");
}
