// Menjalankan migrasi SQL ke database Supabase (atau Postgres apa pun).
// Pakai: pnpm db:push
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const akar = join(dirname(fileURLToPath(import.meta.url)), "..");
const env = (() => {
  try {
    return Object.fromEntries(
      readFileSync(join(akar, ".env.local"), "utf8")
        .split("\n")
        .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
        .map((l) => {
          const i = l.indexOf("=");
          return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
        }),
    );
  } catch {
    return {};
  }
})();

const url = process.env.DATABASE_URL || env.DATABASE_URL;
if (!url || url.includes("PASSWORD")) {
  console.error("DATABASE_URL belum diisi di .env.local");
  process.exit(1);
}

// ponytail: SSL dipaksa kecuali host lokal. Supabase cloud butuh TLS; Postgres Docker tidak.
const lokal = /(^|@)(localhost|127\.0\.0\.1)(:|\/)/.test(url);
const client = new pg.Client({
  connectionString: url,
  ssl: lokal ? false : { rejectUnauthorized: false },
});
await client.connect();

await client.query(`
  create table if not exists skema_migrasi (
    nama text primary key,
    dijalankan timestamptz not null default now()
  )`);

const { rows } = await client.query("select nama from skema_migrasi");
const sudah = new Set(rows.map((r) => r.nama));

const dir = join(akar, "db", "migrations");
const berkas = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();

for (const f of berkas) {
  if (sudah.has(f)) {
    console.log("lewati", f);
    continue;
  }
  const sql = readFileSync(join(dir, f), "utf8");
  process.stdout.write(`jalan ${f} ... `);
  try {
    await client.query(sql);
    await client.query("insert into skema_migrasi (nama) values ($1)", [f]);
    console.log("ok");
  } catch (e) {
    console.log("GAGAL");
    console.error(e.message);
    await client.end();
    process.exit(1);
  }
}

await client.end();
console.log("migrasi selesai");
