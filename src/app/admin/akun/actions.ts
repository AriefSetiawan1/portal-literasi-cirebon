"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { adminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

function balik(pesan: string): never {
  redirect(`/admin/akun?pesan=${encodeURIComponent(pesan)}`);
}

export async function buatAkun(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const nama = String(formData.get("nama") ?? "").trim();
  const role = String(formData.get("role") ?? "pengelola");
  const tamanBacaId = String(formData.get("taman_baca_id") ?? "") || null;

  if (!email || password.length < 8 || !nama) {
    balik("Email, nama, dan kata sandi minimal 8 karakter wajib diisi.");
  }

  const admin = adminClient();
  if (!admin) balik("SUPABASE_SERVICE_ROLE_KEY belum diatur di server.");

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { nama, role },
  });
  if (error) balik(error.message);

  // Trigger hanya membuat profil 'pengelola' nonaktif (lihat 0007_harden_signup.sql).
  // Peran & aktivasi yang sebenarnya ditetapkan di sini, lewat service_role.
  if (data.user) {
    await admin.from("profiles").update({ nama, role, is_active: true }).eq("id", data.user.id);
  }

  if (role === "pengelola" && tamanBacaId && data.user) {
    await admin
      .from("pengelola_taman_baca")
      .insert({ user_id: data.user.id, taman_baca_id: tamanBacaId });
  }

  revalidatePath("/admin/akun");
  balik(`Akun ${email} dibuat.`);
}

export async function ubahAkun(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const aktif = String(formData.get("is_active") ?? "") === "true";
  const role = String(formData.get("role") ?? "");

  const supabase = await createClient();
  const isi: Record<string, unknown> = { is_active: aktif };
  if (role) isi.role = role;

  const { error } = await supabase.from("profiles").update(isi).eq("id", id);
  revalidatePath("/admin/akun");
  balik(error ? error.message : "Akun diperbarui.");
}
