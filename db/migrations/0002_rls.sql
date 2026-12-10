-- 0002_rls.sql — kontrol akses berbasis peran
-- Prinsip: anon TIDAK PERNAH menyentuh tabel mentah. Publik lewat RPC agregat.

begin;

-- ─────────────────────────────────────────── helper (security definer = lewati RLS)
create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin' and is_active);
$$;

create or replace function is_pengelola() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'pengelola' and is_active);
$$;

create or replace function kelola_tb(p_tb uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from pengelola_taman_baca
    where user_id = auth.uid() and taman_baca_id = p_tb
  );
$$;

revoke execute on function is_admin, is_pengelola, kelola_tb from public;
grant  execute on function is_admin, is_pengelola, kelola_tb to anon, authenticated;

-- ─────────────────────────────────────────── aktifkan RLS
do $$
declare t text;
begin
  foreach t in array array[
    'wilayah','profiles','periode_survei','instrumen','pertanyaan','opsi_jawaban',
    'rule_version','respons_survei','jawaban_respons','hasil_skor','taman_baca',
    'pengelola_taman_baca','kegiatan_literasi','berita_acara','lampiran_berita_acara',
    'pengajuan','notifikasi'
  ] loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;

-- ─────────────────────────────────────────── master data: baca publik, tulis admin
drop policy if exists wilayah_baca on wilayah;
create policy wilayah_baca on wilayah for select using (true);
drop policy if exists wilayah_tulis on wilayah;
create policy wilayah_tulis on wilayah for all to authenticated
  using (is_admin()) with check (is_admin());

drop policy if exists periode_baca on periode_survei;
create policy periode_baca on periode_survei for select using (true);
drop policy if exists periode_tulis on periode_survei;
create policy periode_tulis on periode_survei for all to authenticated
  using (is_admin()) with check (is_admin());

drop policy if exists instrumen_baca on instrumen;
create policy instrumen_baca on instrumen for select using (aktif or is_admin());
drop policy if exists instrumen_tulis on instrumen;
create policy instrumen_tulis on instrumen for all to authenticated
  using (is_admin()) with check (is_admin());

drop policy if exists pertanyaan_baca on pertanyaan;
create policy pertanyaan_baca on pertanyaan for select using (
  exists (select 1 from instrumen i where i.id = instrumen_id and (i.aktif or is_admin()))
);
drop policy if exists pertanyaan_tulis on pertanyaan;
create policy pertanyaan_tulis on pertanyaan for all to authenticated
  using (is_admin()) with check (is_admin());

drop policy if exists opsi_baca on opsi_jawaban;
create policy opsi_baca on opsi_jawaban for select using (
  exists (select 1 from pertanyaan p join instrumen i on i.id = p.instrumen_id
          where p.id = pertanyaan_id and (i.aktif or is_admin()))
);
drop policy if exists opsi_tulis on opsi_jawaban;
create policy opsi_tulis on opsi_jawaban for all to authenticated
  using (is_admin()) with check (is_admin());

-- rule_version hanya admin: publik menerima kategori lewat RPC
drop policy if exists rule_baca on rule_version;
create policy rule_baca on rule_version for select to authenticated using (is_admin());
drop policy if exists rule_tulis on rule_version;
create policy rule_tulis on rule_version for all to authenticated
  using (is_admin()) with check (is_admin());

-- ─────────────────────────────────────────── akun
drop policy if exists profil_baca on profiles;
create policy profil_baca on profiles for select to authenticated
  using (id = auth.uid() or is_admin());
drop policy if exists profil_tulis on profiles;
create policy profil_tulis on profiles for all to authenticated
  using (is_admin()) with check (is_admin());

-- ─────────────────────────────────────────── data survei: admin saja
drop policy if exists respons_baca on respons_survei;
create policy respons_baca on respons_survei for select to authenticated using (is_admin());
drop policy if exists respons_ubah on respons_survei;
create policy respons_ubah on respons_survei for update to authenticated
  using (is_admin()) with check (is_admin());

drop policy if exists jawaban_baca on jawaban_respons;
create policy jawaban_baca on jawaban_respons for select to authenticated using (is_admin());

drop policy if exists hasil_baca on hasil_skor;
create policy hasil_baca on hasil_skor for select to authenticated using (is_admin());

-- ─────────────────────────────────────────── taman baca & kegiatan
drop policy if exists tb_baca on taman_baca;
create policy tb_baca on taman_baca for select using (
  (status_verifikasi = 'terverifikasi' and aktif) or is_admin() or kelola_tb(id)
);
drop policy if exists tb_tulis on taman_baca;
create policy tb_tulis on taman_baca for all to authenticated
  using (is_admin()) with check (is_admin());

drop policy if exists ptb_baca on pengelola_taman_baca;
create policy ptb_baca on pengelola_taman_baca for select to authenticated
  using (user_id = auth.uid() or is_admin());
drop policy if exists ptb_tulis on pengelola_taman_baca;
create policy ptb_tulis on pengelola_taman_baca for all to authenticated
  using (is_admin()) with check (is_admin());

drop policy if exists kegiatan_baca on kegiatan_literasi;
create policy kegiatan_baca on kegiatan_literasi for select using (
  status_verifikasi = 'terverifikasi' or is_admin() or kelola_tb(taman_baca_id)
);
drop policy if exists kegiatan_tulis on kegiatan_literasi;
create policy kegiatan_tulis on kegiatan_literasi for all to authenticated
  using (is_admin()) with check (is_admin());

-- ─────────────────────────────────────────── berita acara (tanpa approval)
drop policy if exists berita_baca on berita_acara;
create policy berita_baca on berita_acara for select using (
  status = 'terpublikasi' or is_admin() or penulis_id = auth.uid()
  or (taman_baca_id is not null and kelola_tb(taman_baca_id))
);
drop policy if exists berita_tambah on berita_acara;
create policy berita_tambah on berita_acara for insert to authenticated
  with check (
    penulis_id = auth.uid()
    and (is_admin() or (taman_baca_id is not null and kelola_tb(taman_baca_id)))
  );
drop policy if exists berita_ubah on berita_acara;
create policy berita_ubah on berita_acara for update to authenticated
  using (is_admin() or (taman_baca_id is not null and kelola_tb(taman_baca_id)))
  with check (is_admin() or (taman_baca_id is not null and kelola_tb(taman_baca_id)));
drop policy if exists berita_hapus on berita_acara;
create policy berita_hapus on berita_acara for delete to authenticated
  using (is_admin() or (taman_baca_id is not null and kelola_tb(taman_baca_id)));

-- lampiran mengikuti keterbacaan induknya (RLS berita_acara ikut berlaku di subquery)
drop policy if exists lampiran_baca on lampiran_berita_acara;
create policy lampiran_baca on lampiran_berita_acara for select using (
  exists (select 1 from berita_acara b where b.id = berita_acara_id)
);
drop policy if exists lampiran_tambah on lampiran_berita_acara;
create policy lampiran_tambah on lampiran_berita_acara for insert to authenticated
  with check (exists (
    select 1 from berita_acara b
    where b.id = berita_acara_id
      and (b.penulis_id = auth.uid() or is_admin() or kelola_tb(b.taman_baca_id))
  ));
drop policy if exists lampiran_hapus on lampiran_berita_acara;
create policy lampiran_hapus on lampiran_berita_acara for delete to authenticated
  using (exists (
    select 1 from berita_acara b
    where b.id = berita_acara_id
      and (is_admin() or kelola_tb(b.taman_baca_id))
  ));

-- ─────────────────────────────────────────── pengajuan
drop policy if exists pengajuan_baca on pengajuan;
create policy pengajuan_baca on pengajuan for select to authenticated
  using (pengelola_id = auth.uid() or is_admin());
drop policy if exists pengajuan_tambah on pengajuan;
create policy pengajuan_tambah on pengajuan for insert to authenticated
  with check (pengelola_id = auth.uid() and is_pengelola());
drop policy if exists pengajuan_ubah on pengajuan;
create policy pengajuan_ubah on pengajuan for update to authenticated
  using (is_admin()) with check (is_admin());

-- ─────────────────────────────────────────── notifikasi
drop policy if exists notif_baca on notifikasi;
create policy notif_baca on notifikasi for select to authenticated using (user_id = auth.uid());
drop policy if exists notif_ubah on notifikasi;
create policy notif_ubah on notifikasi for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ─────────────────────────────────────────── grant tabel
grant usage on schema public to anon, authenticated;

grant select on wilayah, periode_survei, instrumen, pertanyaan, opsi_jawaban to anon, authenticated;
grant select on taman_baca, kegiatan_literasi, berita_acara, lampiran_berita_acara to anon;
grant select, insert, update, delete on
  profiles, taman_baca, kegiatan_literasi, pengelola_taman_baca,
  berita_acara, lampiran_berita_acara, pengajuan, notifikasi
  to authenticated;
grant select, update on respons_survei to authenticated;
grant select on jawaban_respons, hasil_skor, rule_version to authenticated;
grant usage, select on sequence jawaban_respons_id_seq to authenticated;

commit;
