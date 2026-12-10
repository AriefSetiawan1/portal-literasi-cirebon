"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function masuk(_prev: string | null, formData: FormData): Promise<string | null> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "");

  if (!email || !password) return "Email dan kata sandi wajib diisi.";

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return "Login gagal. Periksa email dan kata sandi.";

  redirect(next && next.startsWith("/") ? next : "/");
}
