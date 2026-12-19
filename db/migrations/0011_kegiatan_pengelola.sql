-- 0011_kegiatan_pengelola.sql
-- Pengelola dapat menulis kegiatan literasi langsung (terbit tanpa persetujuan
-- admin) untuk taman baca yang ia kelola, seperti berita acara.
begin;

alter table kegiatan_literasi
  add column if not exists created_by uuid references profiles(id) default auth.uid();

-- insert: hanya pengelola untuk TB yang dikelola, status dipaksa terverifikasi
drop policy if exists kegiatan_tambah on kegiatan_literasi;
create policy kegiatan_tambah on kegiatan_literasi for insert to authenticated
  with check (
    is_pengelola()
    and kelola_tb(taman_baca_id)
    and status_verifikasi = 'terverifikasi'
    and created_by = auth.uid()
  );

drop policy if exists kegiatan_ubah on kegiatan_literasi;
create policy kegiatan_ubah on kegiatan_literasi for update to authenticated
  using (is_pengelola() and kelola_tb(taman_baca_id))
  with check (
    is_pengelola()
    and kelola_tb(taman_baca_id)
    and status_verifikasi = 'terverifikasi'
  );

drop policy if exists kegiatan_hapus on kegiatan_literasi;
create policy kegiatan_hapus on kegiatan_literasi for delete to authenticated
  using (is_pengelola() and kelola_tb(taman_baca_id));

commit;
