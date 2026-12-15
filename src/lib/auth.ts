import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Profil = { id: string; nama: string; role: "admin" | "pengelola"; is_active: boolean };

export async function profilSaya(): Promise<{ userId: string; profil: Profil } | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("profiles")
    .select("id, nama, role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (!data) return null;
  if ((data as { is_active?: boolean }).is_active === false) return null;
  return { userId: user.id, profil: data as Profil };
}

export async function wajibAdmin() {
  const sesi = await profilSaya();
  if (!sesi) redirect("/login?next=/admin");
  if (sesi.profil.role !== "admin") redirect("/kelola");
  return sesi;
}

export async function wajibPengelola() {
  const sesi = await profilSaya();
  if (!sesi) redirect("/login?next=/kelola");
  if (sesi.profil.role !== "pengelola") redirect("/admin");
  return sesi;
}
