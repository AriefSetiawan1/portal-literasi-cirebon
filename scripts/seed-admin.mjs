// Membuat akun admin pertama lewat Admin API (butuh SERVICE_ROLE_KEY).
// Pakai: pnpm db:admin
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const akar = join(dirname(fileURLToPath(import.meta.url)), "..");
const env = Object.fromEntries(
  readFileSync(join(akar, ".env.local"), "utf8")
    .split("\n")
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    }),
);

const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY;
const email = env.ADMIN_EMAIL;
const password = env.ADMIN_PASSWORD;
const nama = env.ADMIN_NAMA || "Admin Dispusip";

if (!url || !key || !email || !password) {
  console.error("Lengkapi NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_EMAIL, ADMIN_PASSWORD di .env.local");
  process.exit(1);
}

const admin = createClient(url, key, { auth: { persistSession: false } });

const { data, error } = await admin.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  user_metadata: { nama, role: "admin" },
});

if (error) {
  if (String(error.message).toLowerCase().includes("already")) {
    // Akun sudah ada: tetap pastikan profilnya admin & aktif (trigger 0007 membuat nonaktif).
    const { data: ada } = await admin.auth.admin.listUsers();
    const u = ada?.users?.find((x) => x.email === email);
    if (u) await admin.from("profiles").update({ role: "admin", nama, is_active: true }).eq("id", u.id);
    console.log("Akun sudah ada, profil diselaraskan:", email);
    process.exit(0);
  }
  console.error(error.message);
  process.exit(1);
}

// Trigger 0007 hanya membuat profil 'pengelola' nonaktif; peran asli ditetapkan di sini.
await admin.from("profiles").update({ role: "admin", nama, is_active: true }).eq("id", data.user.id);
console.log("Admin dibuat:", email);
