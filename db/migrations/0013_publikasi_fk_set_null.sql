-- 0013_publikasi_fk_set_null.sql
-- Menghapus akun admin yang pernah mengubah status publikasi tidak boleh gagal
-- karena FK audit; referensinya cukup dikosongkan.
begin;

alter table publikasi_tkm drop constraint if exists publikasi_tkm_diubah_oleh_fkey;
alter table publikasi_tkm
  add constraint publikasi_tkm_diubah_oleh_fkey
  foreign key (diubah_oleh) references profiles(id) on delete set null;

commit;
