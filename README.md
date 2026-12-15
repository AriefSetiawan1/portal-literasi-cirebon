# LENTERA — Portal Literasi Kabupaten Cirebon

**LENTERA (Layanan Peta Taman Baca dan Acara Literasi)** Kabupaten Cirebon adalah portal web
literasi untuk **Dinas Perpustakaan dan Kearsipan (Dispusip) Kabupaten Cirebon**: menyajikan hasil **Survei Tingkat Kegemaran Membaca (TKM)**, **Peta Literasi** taman baca,
**berita acara** kegiatan literasi, serta panel **admin** dan **pengelola** untuk mengelola
data, instrumen survei, pengajuan, dan akun.

Dibangun dengan **Next.js 16 (App Router) + Supabase (Postgres, Auth, Storage, RLS)** dan
Tailwind CSS 4. Seluruh aturan akses ditegakkan di database (RLS/RPC), bukan hanya di UI.

## Fitur utama

### Publik

| Halaman | Isi |
|---|---|
| `/` | Beranda: ringkasan TKM, IPM, jumlah taman baca terverifikasi, tautan layanan |
| `/survei` | Survei TKM anonim (10–15 menit); jawaban disimpan lewat `rpc('kirim_survei')` |
| `/dashboard` | Dashboard publik TKM: sub-indeks, sebaran per kecamatan, tren; filter wilayah, usia, jenis kelamin, pendidikan, pekerjaan |
| `/peta` | Peta Literasi (Leaflet + OpenStreetMap): titik taman baca terverifikasi, kegiatan, berita acara |
| `/berita-acara` | Daftar & detail berita acara literasi |
| `/login` | Masuk untuk pengelola dan admin |

### Pengelola taman baca (`/kelola`)

- Mengajukan **data baru** atau **perubahan** taman baca/kegiatan lewat form pengajuan.
- Form pengajuan memakai **pemilih lokasi peta**: klik peta atau geser pin, cari nama
  tempat, alamat & kecamatan terisi otomatis lewat reverse geocode.
- Memilih taman baca yang sudah ada pada "Ubah data yang sudah ada" otomatis mengisi
  kolom form (nama, alamat, kecamatan, koordinat, deskripsi).
- Mengelola berita acara untuk taman baca yang dikelolanya.

### Admin Dispusip (`/admin`)

- Dashboard ringkasan: total respons, jumlah tersaring, pengajuan menunggu, taman baca
  menunggu verifikasi, nilai TKM internal, respons per status, serta grafik
  **sebaran responden per kecamatan**, **komposisi jenis kelamin**, dan **rentang usia**.
- **Data survei**: meninjau respons, status, catatan admin.
- **Instrumen**: menyunting pertanyaan/opsi, membuat versi baru, membatalkan versi.
- **Pengajuan**: menyetujui/menolak pengajuan data baru atau perubahan.
- **Taman baca**: tambah/ubah data taman baca dengan pemilih lokasi peta.
- **Berita acara**: menulis berita acara (opsional ditautkan ke taman baca).
- **Akun**: membuat dan mengaktifkan/menonaktifkan akun pengelola/admin.

## Peran pengguna

| Peran | Akses |
|---|---|
| **anon** | Hanya baca data publik: wilayah, instrumen aktif, taman baca terverifikasi, berita acara terpublikasi, agregat statistik lewat RPC. Tidak punya grant ke `respons_survei`, `jawaban_respons`, `hasil_skor`. |
| **pengelola** | Hanya taman baca yang terhubung lewat `pengelola_taman_baca`; mengajukan data dan mengelola berita acara taman baca miliknya. |
| **admin** | Seluruh data dan seluruh menu panel admin. |

Akun berstatus **nonaktif** (`profiles.is_active = false`) ditolak saat login dan di
middleware sesi: sesi lama dihapus lalu diarahkan ke `/login?pesan=nonaktif`.

## Teknologi

- **Framework**: Next.js 16 App Router, React 19, TypeScript
- **Database & Auth**: Supabase (Postgres + Row Level Security, Supabase Auth via `@supabase/ssr`)
- **UI**: Tailwind CSS 4, font Plus Jakarta Sans; palet teal `#0F5E5C`, aksen amber `#F2A93B`, kanvas `#FAF8F3`
- **Peta**: Leaflet 1.9 + tile OpenStreetMap; geocoding lewat proxy server `/api/geocode` (Nominatim)
- **Validasi**: Zod
- **Grafik**: komponen SVG/CSS bawaan (tanpa library chart tambahan)
- **Paket manager**: pnpm

## Tangkapan layar

| Beranda | Dashboard publik | Peta Literasi |
|---|---|---|
| ![Beranda](docs/shots/beranda.png) | ![Dashboard](docs/shots/dashboard.png) | ![Peta](docs/shots/peta-titik.png) |

| Survei | Berita acara | Login |
|---|---|---|
| ![Survei](docs/shots/survei.png) | ![Berita acara](docs/shots/berita.png) | ![Login](docs/shots/login.png) |

## Struktur repositori

```
src/
  app/
    (publik)/        beranda, survei, dashboard, peta, berita acara, login
    admin/           panel admin: dashboard, respons, instrumen, pengajuan,
                     taman baca, berita acara, akun
    kelola/          panel pengelola: pengajuan, berita acara
    api/geocode/     proxy geocoding & reverse geocoding (Nominatim)
    auth/signout/    route keluar
  components/        DashboardShell, PetaPilihLokasi, BeritaAcaraAdmin, GrafikRespons, ...
  lib/
    supabase/        client server/browser, middleware sesi
    actions/         server action bersama (berita acara)
    auth.ts          profilSaya, wajibAdmin, wajibPengelola
    types.ts         tipe & konstanta bersama
db/
  migrations/        skema, RLS, scoring/TKM, seed wilayah & instrumen (idempoten)
  seed_instrumen.py  generator seed kuesioner
  erd.py             generator ERD → docs/erd.html
  test/              uji rumus skor + RLS (Postgres Docker)
scripts/
  migrate.mjs        menjalankan migrasi SQL (pnpm db:push)
  seed-admin.mjs     membuat akun admin pertama (pnpm db:admin)
docs/                ERD dan tangkapan layar
supabase/            konfigurasi Supabase CLI untuk pengembangan lokal
```

| Bagian | Lokasi |
|---|---|
| Skema + RLS + rumus TKM | `db/migrations/*.sql` |
| Uji rumus & RLS | `db/test/02_scoring_test.sql` |
| Generator ERD | `db/erd.py` → `docs/erd.html` |
| Generator seed kuesioner | `db/seed_instrumen.py` → `0005_seed_instrumen.sql` |
| Aplikasi | `src/app` |

## Setup

1. **Isi `.env.local`** (salin dari `.env.example`):

   ```
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   SUPABASE_SERVICE_ROLE_KEY=...
   DATABASE_URL=postgresql://postgres:PASSWORD@db.<ref>.supabase.co:5432/postgres
   ```

   `DATABASE_URL` diambil dari **Settings → Database → Connection string → URI**.
   Ganti `[YOUR-PASSWORD]` dengan kata sandi database.

2. **Jalankan migrasi** (idempoten, tercatat di tabel `skema_migrasi`):

   ```bash
   pnpm db:push
   ```

3. **Buat akun admin pertama**:

   ```bash
   pnpm db:admin
   ```

4. **Jalankan**:

   ```bash
   pnpm dev
   ```

## Menjalankan tanpa Supabase cloud (lokal)

Berguna untuk uji coba sebelum punya project cloud. Butuh Docker.

```bash
npx supabase start     # sekali jalan, ±2–5 menit (menarik image)
pnpm db:push           # migrasi ke 127.0.0.1:54322
pnpm db:admin          # akun admin sesuai ADMIN_* di .env.local
pnpm dev
```

Isi `.env.local` untuk mode lokal:

```
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<JWT role anon>
SUPABASE_SERVICE_ROLE_KEY=<JWT role service_role>
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres
```

Kunci JWT lokal ditandatangani `JWT_SECRET` dari `npx supabase status` (default:
`super-secret-jwt-token-with-at-least-32-characters-long`, payload `{"role":"anon"}` /
`{"role":"service_role"}`). Studio: http://127.0.0.1:54323 · Mailpit: http://127.0.0.1:54324.

Hentikan dengan `npx supabase stop` (tanpa `--no-backup` agar data tersimpan).

## Perintah

| Perintah | Fungsi |
|---|---|
| `pnpm dev` | server pengembangan |
| `pnpm build` | build produksi |
| `pnpm start` | server produksi |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | cek TypeScript |
| `pnpm db:push` | jalankan migrasi SQL |
| `pnpm db:admin` | buat akun admin |
| `pnpm db:erd` | gambar ulang `docs/erd.html` |
| `pnpm db:instrumen` | generate ulang seed kuesioner |

## Aturan akses (ditegakkan di RLS, bukan di UI)

- **anon**: hanya baca data yang memang publik (wilayah, instrumen aktif, taman baca terverifikasi,
  berita acara terpublikasi). Tidak punya grant ke `respons_survei`, `jawaban_respons`, `hasil_skor`.
- **Survei publik** masuk lewat satu pintu: `rpc('kirim_survei')` — validasi, penyaring,
  penyimpanan, dan skor dalam satu transaksi.
- **Dashboard publik** lewat `rpc('tkm_ringkasan')` / `tkm_per_kecamatan` / `tkm_tren` — agregat
  saja, tidak pernah baris mentah.
- **pengelola**: hanya taman baca yang terhubung lewat `pengelola_taman_baca`.
- **admin**: seluruh data.
- Pengelola wajib menautkan berita acara ke taman baca yang dikelolanya (validasi server + RLS).

## Rumus TKM (server-side, `db/migrations/0003_scoring.sql`)

```
nilai_X        = (skor_X / 4) × 100
TKM_individu   = 0.30·FM + 0.30·DM + 0.40·JBB
pra/saat/pasca = Σ skor dimensi / (jumlah item × 4) × 100
IPM            = rata-rata tiga sub-indeks
```

Reverse scoring: `skor_final = (skala_max + 1) − skor_mentah` untuk item bertanda `is_reverse`
(saat ini hanya Q62). Kedua nilai disimpan supaya bisa diaudit.

Kategori 5 pita 20 poin. Bobot + interval disimpan di `rule_version` beserta `snapshot`
instrumen, sehingga mengubah bobot tidak mengubah hasil periode lama.

## Uji

```bash
docker run -d --name pl-pg -e POSTGRES_PASSWORD=uji -p 55432:5432 postgres:16
docker exec -i pl-pg psql -U postgres -v ON_ERROR_STOP=1 < db/test/bootstrap.sql
for f in db/migrations/*.sql; do
  docker exec -i pl-pg psql -U postgres -v ON_ERROR_STOP=1 < "$f"
done
docker exec -i pl-pg psql -U postgres -v ON_ERROR_STOP=1 < db/test/02_scoring_test.sql
```

Hasil yang diharapkan: `SEMUA UJI SKOR + RLS LULUS`.

## Yang masih perlu dilengkapi

- **Instrumen sudah terisi dari kuesioner resmi**: 72 baris = 71 nomor + `Q8b` (kecamatan, tambahan
  portal untuk peta/filter). 32 item pra, 16 saat, 10 pasca, 3 indikator inti, 2 penyaring,
  9 demografi. Satu item reverse (`Q62`).
- **Perlu konfirmasi pemilik instrumen** (bukan bug, tapi memengaruhi skor):
  - `Q11` dan `Q13` — opsinya tidak terbaca di dokumen; sementara dipakai 4 pita
    (`<1 jam / 1–1:59 / 2–2:59 / ≥3 jam` dan `1–2 / 3–4 / 5–6 / >6 bahan`).
  - `Q6` (Pekerjaan) dan `Q7` (Provinsi) — daftar opsi di dokumen berupa dropdown yang tidak
    ikut ter-ekstrak; dipakai daftar umum.
  - `Q24`–`Q27` — teks berakhiran "…", opsinya rentang angka; sementara memakai
    Tidak Pernah/Jarang/Sering/Selalu.
  - `Q20` dan `Q21` (membaca karena dorongan orang lain / kewajiban) saat ini **tidak** di-reverse.
    Kalau dimaksudkan sebagai item negatif, tandai `is_reverse` di `db/seed_instrumen.py`.
- **Sebaran TKM per kecamatan di peta** belum berupa choropleth: `wilayah` belum menyimpan
  centroid. Saat ini tampil sebagai daftar berwarna. Tambahkan `lat`/`lng` di `wilayah` untuk
  menggambar poligon/titik berwarna.
- Audit log dan pencegahan respons ganda memang di luar lingkup rilis awal (PRD §4).
