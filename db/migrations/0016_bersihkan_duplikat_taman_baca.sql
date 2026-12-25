-- 0016_bersihkan_duplikat_taman_baca.sql — rapikan taman baca duplikat hasil pengajuan berulang.
-- Duplikat = nama, alamat, dan pembuat sama; bukan yang tertua; tidak punya kegiatan/berita.
-- Pengajuan yang menunjuk duplikat diarahkan ke taman baca yang dipertahankan.
begin;

create temp table _duplikat_tb on commit drop as
with ranked as (
  select tb.id,
         first_value(tb.id) over (
           partition by tb.nama, tb.alamat, tb.created_by
           order by tb.created_at, tb.id
         ) as utama,
         row_number() over (
           partition by tb.nama, tb.alamat, tb.created_by
           order by tb.created_at, tb.id
         ) as rn
    from taman_baca tb
   where tb.created_by is not null
)
select r.id, r.utama
  from ranked r
 where r.rn > 1
   and not exists (select 1 from kegiatan_literasi k where k.taman_baca_id = r.id)
   and not exists (select 1 from berita_acara b where b.taman_baca_id = r.id);

update pengajuan p
   set target_id = d.utama
  from _duplikat_tb d
 where p.target_id = d.id;

delete from taman_baca tb
 using _duplikat_tb d
 where tb.id = d.id;

commit;
