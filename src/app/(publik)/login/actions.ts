"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function masuk(_prev: string | null, formData: FormData): Promise<string | null> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "");

  if (!email || !password) return "Email dan kata sandi wajib diisi.";

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    // status 0 / AuthRetryableFetchError: jaringan ke Supabase putus, bukan salah sandi.
    if (!error.status || error.name === "AuthRetryableFetchError") {
      return "Server login Supabase tidak merespons. Periksa koneksi lalu coba lagi.";
    }
    if (error.code === "invalid_credentials" || error.status === 400) {
      return "Email atau kata sandi salah.";
    }
    if (error.code === "email_not_confirmed") return "Email belum dikonfirmasi.";
    return `Login gagal (${error.code ?? error.status ?? "tidak diketahui"}). Coba lagi.`;
  }

  // Status akun & peran selalu dicek, termasuk saat datang lewat ?next=.
  const { data: profil } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profil?.is_active === false) {
    await supabase.auth.signOut();
    return "Akun Anda belum diaktifkan admin Disarpus.";
  }

  // Tanpa ?next=, arahkan langsung ke area sesuai peran.
  let tujuan = next && next.startsWith("/") ? next : "";
  if (!tujuan) {
    tujuan = profil?.role === "admin" ? "/admin" : profil?.role === "pengelola" ? "/kelola" : "/";
  }

  redirect(tujuan);
}
