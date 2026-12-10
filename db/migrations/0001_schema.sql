-- 0001_schema.sql — Portal Literasi Kabupaten Cirebon
-- Sumber: ERD (docs/erd.html), PRD v0.2
-- Idempoten: aman dijalankan ulang pada database kosong.

begin;

-- ─────────────────────────────────────────────────────────── wilayah
create table if not exists wilayah (
  id        uuid primary key default gen_random_uuid(),
  tipe      text not null check (tipe in ('kabupaten_kota','kecamatan')),
  nama      text not null,
  parent_id uuid references wilayah(id) on delete restrict
);
create unique index if not exists wilayah_root_uniq on wilayah (nama) where parent_id is null;
create unique index if not exists wilayah_anak_uniq on wilayah (parent_id, nama) where parent_id is not null;

-- ─────────────────────────────────────────────────────────── akun
create table if not exists profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  nama       text not null,
  role       text not null check (role in ('admin','pengelola')),
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);

create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, nama, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'nama', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'role', 'pengelola')
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- ─────────────────────────────────────────────────────────── instrumen survei
create table if not exists periode_survei (
  id              uuid primary key default gen_random_uuid(),
  nama            text not null,
  tahun           int  not null,
  tanggal_mulai   date,
  tanggal_selesai date,
  status          text not null default 'draft' check (status in ('draft','aktif','tutup')),
  created_at      timestamptz not null default now()
);
-- hanya boleh satu periode aktif
create unique index if not exists periode_satu_aktif
  on periode_survei (status) where status = 'aktif';

create table if not exists instrumen (
  id         uuid primary key default gen_random_uuid(),
  periode_id uuid not null references periode_survei(id) on delete restrict,
  nama       text not null,
  versi      int  not null default 1,
  aktif      boolean not null default true,
  created_at timestamptz not null default now(),
  unique (periode_id, versi)
);

create table if not exists pertanyaan (
  id           uuid primary key default gen_random_uuid(),
  instrumen_id uuid not null references instrumen(id) on delete cascade,
  kode_soal    text not null,          -- Q1..Q71 (+Q8b kecamatan asal), stabil
  nomor_tampil int  not null,          -- boleh dobel: dua soal bernomor 9
  teks         text not null,
  tipe         text not null check (tipe in ('pilihan','likert','wilayah')),
  peran        text not null check (peran in ('penyaring','demografi','indikator_inti','dimensi')),
  kunci        text,                   -- kunci semantik untuk demografi: usia, jenis_kelamin, dst
  dimensi      text check (dimensi in ('pra','saat','pasca')),
  is_reverse   boolean not null default false,
  skala_max    int  not null default 4,
  wajib        boolean not null default true,
  urutan       int  not null,
  unique (instrumen_id, kode_soal),
  unique (instrumen_id, urutan),
  check ((peran = 'dimensi') = (dimensi is not null))
);

create table if not exists opsi_jawaban (
  id            uuid primary key default gen_random_uuid(),
  pertanyaan_id uuid not null references pertanyaan(id) on delete cascade,
  label         text not null,
  skor          int  not null default 0,
  urutan        int  not null,
  unique (pertanyaan_id, urutan)
);

create table if not exists rule_version (
  id                 uuid primary key default gen_random_uuid(),
  instrumen_id       uuid not null references instrumen(id) on delete restrict,
  versi              int  not null,
  bobot              jsonb not null,             -- {"dm":0.30,"fm":0.30,"jbb":0.40}
  interval_kategori  jsonb not null,             -- [[0,20,"Sangat Rendah"], ...]
  min_responden_n    int  not null default 30,   -- ambang label "Sampel terbatas"
  snapshot           jsonb,                      -- salinan instrumen saat dipakai
  created_at         timestamptz not null default now(),
  unique (instrumen_id, versi)
);

-- ─────────────────────────────────────────────────────────── respons survei
create table if not exists respons_survei (
  id              uuid primary key default gen_random_uuid(),
  periode_id      uuid not null references periode_survei(id) on delete restrict,
  instrumen_id    uuid not null references instrumen(id) on delete restrict,
  rule_version_id uuid not null references rule_version(id) on delete restrict,
  wilayah_id      uuid references wilayah(id) on delete restrict,  -- kecamatan asal
  demografi       jsonb not null default '{}'::jsonb,              -- denormalisasi untuk filter
  lolos_penyaring boolean not null,
  status          text not null default 'valid'
                  check (status in ('valid','tidak_lengkap','perlu_pemeriksaan','tidak_lolos_penyaring')),
  catatan_admin   text,
  created_at      timestamptz not null default now(),
  check (status <> 'valid' or lolos_penyaring)
);
create index if not exists respons_periode_wilayah on respons_survei (periode_id, wilayah_id);
create index if not exists respons_demografi_gin on respons_survei using gin (demografi);

create table if not exists jawaban_respons (
  id            bigserial primary key,
  respons_id    uuid not null references respons_survei(id) on delete cascade,
  pertanyaan_id uuid not null references pertanyaan(id) on delete restrict,
  opsi_id       uuid references opsi_jawaban(id) on delete restrict,
  nilai_wilayah uuid references wilayah(id) on delete restrict,  -- untuk tipe 'wilayah'
  skor_mentah   int,
  skor_final    int,   -- sudah dibalik kalau is_reverse
  unique (respons_id, pertanyaan_id)
);
create index if not exists jawaban_pertanyaan on jawaban_respons (pertanyaan_id);

create table if not exists hasil_skor (
  id              uuid primary key default gen_random_uuid(),
  respons_id      uuid not null unique references respons_survei(id) on delete cascade,
  rule_version_id uuid not null references rule_version(id) on delete restrict,
  tkm_individu    numeric(5,2) not null,
  nilai_pra       numeric(5,2),
  nilai_saat      numeric(5,2),
  nilai_pasca     numeric(5,2),
  ipm             numeric(5,2),
  kategori        text not null,
  created_at      timestamptz not null default now()
);
create index if not exists hasil_rule on hasil_skor (rule_version_id);

-- ─────────────────────────────────────────────────────────── taman baca & kegiatan
create table if not exists taman_baca (
  id                uuid primary key default gen_random_uuid(),
  nama              text not null,
  alamat            text,
  kecamatan_id      uuid references wilayah(id) on delete restrict,
  lat               numeric(9,6) check (lat between -90 and 90),
  lng               numeric(9,6) check (lng between -180 and 180),
  deskripsi         text,
  status_verifikasi text not null default 'menunggu'
                    check (status_verifikasi in ('menunggu','terverifikasi','ditolak')),
  aktif             boolean not null default true,
  created_by        uuid references profiles(id),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index if not exists tb_peta on taman_baca (kecamatan_id)
  where status_verifikasi = 'terverifikasi' and aktif;

create table if not exists pengelola_taman_baca (
  user_id       uuid not null references profiles(id) on delete cascade,
  taman_baca_id uuid not null references taman_baca(id) on delete cascade,
  created_at    timestamptz not null default now(),
  primary key (user_id, taman_baca_id)
);

create table if not exists kegiatan_literasi (
  id                uuid primary key default gen_random_uuid(),
  taman_baca_id     uuid not null references taman_baca(id) on delete cascade,
  nama              text not null,
  mulai             timestamptz,
  selesai           timestamptz,
  deskripsi         text,
  status_verifikasi text not null default 'menunggu'
                    check (status_verifikasi in ('menunggu','terverifikasi','ditolak')),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index if not exists kegiatan_terbit on kegiatan_literasi (mulai)
  where status_verifikasi = 'terverifikasi';

-- ─────────────────────────────────────────────────────────── berita acara
create table if not exists berita_acara (
  id               uuid primary key default gen_random_uuid(),
  taman_baca_id    uuid references taman_baca(id) on delete set null,  -- nullable: lokasi teks bebas
  judul            text not null,
  tanggal_kegiatan date not null,
  lokasi_teks      text not null,
  peserta          text,
  uraian           text not null,
  status           text not null default 'draft' check (status in ('draft','terpublikasi')),
  penulis_id       uuid not null references profiles(id),
  published_at     timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (status = 'draft' or published_at is not null)
);
create index if not exists berita_terbit on berita_acara (published_at desc)
  where status = 'terpublikasi';

create table if not exists lampiran_berita_acara (
  id              uuid primary key default gen_random_uuid(),
  berita_acara_id uuid not null references berita_acara(id) on delete cascade,
  path_storage    text not null,
  nama_file       text not null,
  mime            text not null,
  ukuran_byte     int  not null check (ukuran_byte > 0 and ukuran_byte <= 2097152),
  created_at      timestamptz not null default now()
);

-- ─────────────────────────────────────────────────────────── alur pengajuan
create table if not exists pengajuan (
  id           uuid primary key default gen_random_uuid(),
  pengelola_id uuid not null references profiles(id) on delete cascade,
  tipe         text not null check (tipe in ('taman_baca','kegiatan')),
  target_id    uuid,                    -- polimorfik, tanpa FK
  payload      jsonb not null,
  status       text not null default 'menunggu'
               check (status in ('menunggu','disetujui','perlu_revisi','ditolak')),
  catatan_admin text,
  reviewed_by  uuid references profiles(id),
  reviewed_at  timestamptz,
  created_at   timestamptz not null default now(),
  check (status = 'menunggu' or reviewed_at is not null)
);
create index if not exists pengajuan_status on pengajuan (status, created_at desc);

create table if not exists notifikasi (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references profiles(id) on delete cascade,
  tipe       text not null,
  ref_id     uuid,
  pesan      text not null,
  dibaca     boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notif_belum on notifikasi (user_id, dibaca) where not dibaca;

-- ─────────────────────────────────────────────────────────── updated_at
create or replace function set_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

drop trigger if exists tb_updated on taman_baca;
create trigger tb_updated before update on taman_baca
  for each row execute function set_updated_at();
drop trigger if exists kegiatan_updated on kegiatan_literasi;
create trigger kegiatan_updated before update on kegiatan_literasi
  for each row execute function set_updated_at();
drop trigger if exists berita_updated on berita_acara;
create trigger berita_updated before update on berita_acara
  for each row execute function set_updated_at();

commit;
