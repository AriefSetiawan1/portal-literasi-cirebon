# LENTERA — Portal Literasi Kabupaten Cirebon

**LENTERA (Layanan Peta Taman Baca dan Acara Literasi)** Kabupaten Cirebon adalah portal web
literasi untuk **Dinas Perpustakaan dan Kearsipan (Dispusip) Kabupaten Cirebon**. Portal ini
menyajikan hasil **Survei Tingkat Kegemaran Membaca (TKM)**, **Peta Literasi** taman baca,
**berita acara** kegiatan literasi, serta panel **admin** dan **pengelola** untuk mengelola
data, instrumen survei, pengajuan, dan akun.

Dibangun dengan **Next.js 16 (App Router) + Supabase (Postgres, Auth, Storage, RLS)** dan
Tailwind CSS 4. Seluruh aturan akses ditegakkan di database (RLS/RPC), bukan hanya di UI.

## Fitur utama

### Publik

| Halaman | Isi |
|---|---|
| `/` | Beranda: hero, statistik wilayah, dua kartu **TKM** dan **IPM** (mengikuti flag publikasi), layanan utama, serta berita acara terbaru |
| `/survei` | Survei TKM anonim: penyaring kelayakan, demografi, kebiasaan membaca, lalu blok **Pra Membaca**, **Saat Membaca**, dan **Pasca Membaca**. Draf jawaban disimpan sementara di `sessionStorage` |
| `/dashboard` | Dashboard TKM publik: nilai TKM, IPM, tiga sub-indeks, filter kecamatan, kelompok usia, jenis kelamin, pendidikan, dan pekerjaan |
| `/peta` | Peta Literasi (Leaflet + OpenStreetMap): titik taman baca terverifikasi, daftar taman baca, TKM per kecamatan, dan kegiatan literasi mendatang |
| `/berita-acara` | Daftar berita acara terpublikasi |
| `/berita-acara/[id]` | Detail berita acara: informasi kegiatan, uraian, lampiran gambar/berkas, dan status publikasi |
| `/login` | Masuk untuk pengelola dan admin |

Nilai TKM di beranda, dashboard, dan peta hanya ditampilkan setelah admin mengaktifkan
`publikasi_tkm.tampil_publik`. Sebelum itu halaman publik menampilkan status
**"Nilai TKM belum ditampilkan"**.

### Pengelola taman baca (`/kelola`)

- Dashboard ringkasan: taman baca yang dikelola, status verifikasi, pengajuan menunggu, dan
  notifikasi.
- Mengajukan **data baru** atau **perubahan** taman baca/kegiatan lewat form pengajuan.
- Form pengajuan memakai **pemilih lokasi peta**: klik peta atau geser pin, cari nama tempat,
  alamat & kecamatan terisi otomatis lewat reverse geocode.
- Memilih taman baca yang sudah ada pada "Ubah data yang sudah ada" otomatis mengisi kolom
  form (nama, alamat, kecamatan, koordinat, deskripsi).
- Mengelola **kegiatan literasi** untuk taman baca yang dikelolanya.
- Mengelola **berita acara** dan lampirannya untuk taman baca yang dikelolanya.

### Admin Dispusip (`/admin`)

- Dashboard ringkasan: total respons, jumlah tersaring, pengajuan menunggu, taman baca
  menunggu verifikasi, nilai TKM internal, respons per status, serta grafik sebaran responden
  per kecamatan, komposisi jenis kelamin, dan rentang usia.
- **Publikasi TKM**: tombol untuk menampilkan atau menyembunyikan nilai agregat di halaman
  publik lewat RPC `atur_publikasi_tkm`.
- **Data survei**: meninjau respons, status, dan catatan admin.
- **Instrumen**: menyunting pertanyaan/opsi, membuat versi baru, dan membatalkan versi.
- **Pengajuan**: menyetujui, menolak, atau meminta revisi pengajuan data baru/perubahan.
- **Taman baca**: tambah/ubah data taman baca dengan pemilih lokasi peta dan verifikasi data.
- **Berita acara**: menulis, menyunting, menerbitkan, dan mengelola lampiran berita acara.
- **Akun**: membuat dan mengaktifkan/menonaktifkan akun pengelola/admin.

## Peran pengguna

| Peran | Akses |
|---|---|
| **anon** | Hanya baca data publik: wilayah, instrumen aktif, taman baca terverifikasi, kegiatan terverifikasi, berita acara terpublikasi, serta agregat statistik lewat RPC. Tidak punya grant ke `respons_survei`, `jawaban_respons`, `hasil_skor`. |
| **pengelola** | Hanya taman baca yang terhubung lewat `pengelola_taman_baca`; mengajukan data, mengelola kegiatan literasi, dan berita acara taman baca miliknya. |
| **admin** | Seluruh data dan seluruh menu panel admin, termasuk publikasi nilai TKM. |

Akun berstatus **nonaktif** (`profiles.is_active = false`) ditolak saat login dan di
middleware sesi: sesi lama dihapus lalu diarahkan ke `/login?pesan=nonaktif`.

Berita acara berstatus **draft** hanya dapat dibaca penulisnya dan admin; publik hanya melihat
berita acara berstatus **terpublikasi**.

## Teknologi

- **Framework**: Next.js 16 App Router, React 19, TypeScript
- **Database & Auth**: Supabase (Postgres + Row Level Security, Supabase Auth via `@supabase/ssr`,
  Supabase Storage untuk lampiran)
- **UI**: Tailwind CSS 4, font Plus Jakarta Sans; palet teal `#0F5E5C`, aksen amber `#F2A93B`,
  kanvas `#FAF8F3`, dengan komponen ikon SVG inline `Ikon.tsx`
- **Peta**: Leaflet 1.9 + tile OpenStreetMap; geocoding lewat proxy server `/api/geocode`
  (Nominatim)
- **Validasi**: Zod
- **Grafik**: komponen SVG/CSS bawaan (tanpa library chart tambahan)
- **Paket manager**: pnpm

## Tangkapan layar

| Beranda | Peta Literasi | Survei TKM |
|---|---|---|
| ![Beranda](docs/shots/beranda.png) | ![Peta](docs/shots/peta-titik.png) | ![Survei](docs/shots/survei.png) |

| Berita Acara | Detail Berita Acara | Login |
|---|---|---|
| ![Berita acara](docs/shots/berita.png) | ![Detail berita acara](docs/shots/berita-detail.png) | ![Login](docs/shots/login.png) |

> Tampilan publik di atas mengikuti kondisi data saat tangkapan layar dibuat; nilai TKM
> disembunyikan bila `publikasi_tkm.tampil_publik` masih `false`.

## Struktur repositori

```
src/
  app/
    (publik)/        beranda, survei, dashboard, peta, berita acara, login
    admin/           panel admin: dashboard, respons, instrumen, pengajuan,
                     taman baca, berita acara, akun
    kelola/          panel pengelola: dashboard, pengajuan, kegiatan, berita acara
    api/geocode/     proxy geocoding & reverse geocoding (Nominatim)
    auth/signout/    route keluar
  components/        DashboardShell, NavPublik, Ikon, GrafikRespons,
                     PetaPilihLokasi, BeritaAcaraAdmin
  lib/
    supabase/        client server/browser, middleware sesi, admin client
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
docs/
  shots/             tangkapan layar README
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

1. **Pasang dependensi**:

   ```bash
   pnpm install
   ```

2. **Isi `.env.local`** (salin dari `.env.example`):

   ```
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   SUPABASE_SERVICE_ROLE_KEY=...
   DATABASE_URL=postgresql://postgres:***@db.<ref>.supabase.co:5432/postgres
   ADMIN_EMAIL=...
   ADMIN_PASSWORD=...
   ADMIN_NAMA=...
   ```

   `DATABASE_URL` diambil dari **Settings → Database → Connection string → URI**.
   Ganti `[YOUR-PASSWORD]` dengan kata sandi database.

3. **Jalankan migrasi** (idempoten, tercatat di tabel `skema_migrasi`):

   ```bash
   pnpm db:push
   ```

4. **Buat akun admin pertama**:

   ```bash
   pnpm db:admin
   ```

5. **Jalankan**:

   ```bash
   pnpm dev
   ```

Buka http://localhost:3000. Nilai TKM masih tersembunyi sampai admin menekan tombol publikasi
di dashboard admin.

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
DATABASE_URL=postgresql://postgres:***@127.0.0.1:54322/postgres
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
  kegiatan terverifikasi, berita acara terpublikasi). Tidak punya grant ke `respons_survei`,
  `jawaban_respons`, `hasil_skor`.
- **Survei publik** masuk lewat satu pintu: `rpc('kirim_survei')` — validasi, penyaring,
  penyimpanan, dan skor dalam satu transaksi. Respons yang tidak lolos penyaring ditolak dan
  tidak disimpan.
- **Dashboard publik** lewat `rpc('tkm_ringkasan')` / `tkm_per_kecamatan` — agregat saja, tidak
  pernah baris mentah.
- **Publikasi TKM**: flag global `publikasi_tkm.tampil_publik` (default `false`) dibaca halaman
  publik; hanya admin yang dapat mengubahnya lewat `rpc('atur_publikasi_tkm')`.
- **pengelola**: hanya taman baca yang terhubung lewat `pengelola_taman_baca`.
- **admin**: seluruh data.
- Pengelola wajib menautkan kegiatan dan berita acara ke taman baca yang dikelolanya (validasi
  server + RLS).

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
instrumen, sehingga mengubah bobot tidak mengubah hasil periode lama. Kelompok dengan jumlah
responden di bawah `min_responden_n` (30) diberi label **sampel terbatas**.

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
