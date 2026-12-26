-- db/test/02_scoring_test.sql — uji rumus terhadap hitungan manual
-- Rumus TKM: 0.15·pra + 0.50·saat + 0.35·pasca
-- Kasus 1 (semua maksimum):  TKM 97.38 | pra 100 | saat 100 | pasca 92.50 | IPM 97.50
--   Q62 reverse: mentah 4 -> final 1, jadi pasca = (9*4 + 1)/(10*4)*100 = 92.50
-- Kasus 2 (semua minimum):  TKM 27.63 | pra 25  | saat 25  | pasca 32.50 | IPM 27.50
--   Q62 reverse: mentah 1 -> final 4, jadi pasca = (9*1 + 4)/(10*4)*100 = 32.50
-- Kasus 3 (penyaring "Tidak"): ditolak, tidak ada baris tersimpan.

\set ON_ERROR_STOP on
begin;

insert into auth.users (id, email, encrypted_password, email_confirmed_at, raw_user_meta_data)
values
  ('00000000-0000-0000-0000-0000000000a1', 'admin@uji.id', 'x', now(),
   '{"nama":"Admin Uji","role":"admin"}'),
  ('00000000-0000-0000-0000-0000000000b1', 'pengelola@uji.id', 'x', now(),
   '{"nama":"Pengelola Uji","role":"pengelola"}')
on conflict (id) do nothing;

do $$
declare
  v_inst uuid; v_kec uuid; v_kab uuid; v_usia text; v_max jsonb; v_min jsonb; v_gagal jsonb;
  v_r uuid; h hasil_skor; v_n bigint; v_tkm numeric; v_jumlah bigint;
begin
  select i.id into v_inst from instrumen i
    join periode_survei p on p.id = i.periode_id where p.status = 'aktif' limit 1;
  select w.id, w.parent_id into v_kec, v_kab
    from wilayah w where w.tipe = 'kecamatan' limit 1;
  if v_inst is null or v_kec is null then raise exception 'seed belum jalan'; end if;

  -- jawaban ekstrem: mode 'max' atau 'min' untuk pertanyaan berskor,
  -- penyaring selalu dijawab "Ya" kecuali diminta gagal.
  v_max := (
    select jsonb_agg(
      case when p.tipe = 'wilayah'
        then jsonb_build_object('kode_soal', p.kode_soal, 'nilai_wilayah', v_kec)
        else jsonb_build_object('kode_soal', p.kode_soal, 'opsi_id',
          (select o.id from opsi_jawaban o where o.pertanyaan_id = p.id
            order by o.skor desc, o.urutan limit 1))
      end order by p.urutan)
    from pertanyaan p where p.instrumen_id = v_inst);

  v_min := (
    select jsonb_agg(
      case when p.tipe = 'wilayah'
        then jsonb_build_object('kode_soal', p.kode_soal, 'nilai_wilayah', v_kec)
        else jsonb_build_object('kode_soal', p.kode_soal, 'opsi_id',
          (select o.id from opsi_jawaban o where o.pertanyaan_id = p.id
            order by (case when p.peran = 'penyaring' then -o.skor else o.skor end),
                     o.urutan limit 1))
      end order by p.urutan)
    from pertanyaan p where p.instrumen_id = v_inst);

  v_gagal := (
    select jsonb_agg(
      case when p.tipe = 'wilayah'
        then jsonb_build_object('kode_soal', p.kode_soal, 'nilai_wilayah', v_kec)
        else jsonb_build_object('kode_soal', p.kode_soal, 'opsi_id',
          (select o.id from opsi_jawaban o where o.pertanyaan_id = p.id
            order by (case when p.peran = 'penyaring' then o.skor else -o.skor end),
                     o.urutan limit 1))
      end order by p.urutan)
    from pertanyaan p where p.instrumen_id = v_inst);

  -- ── kasus 1
  v_r := kirim_survei(v_inst, v_max);
  select * into h from hasil_skor where respons_id = v_r;
  if h.tkm_individu <> 97.38 or h.nilai_pra <> 100 or h.nilai_saat <> 100
     or h.nilai_pasca <> 92.50 or h.ipm <> 97.50 then
    raise exception 'KASUS MAX salah: tkm=% pra=% saat=% pasca=% ipm=%',
      h.tkm_individu, h.nilai_pra, h.nilai_saat, h.nilai_pasca, h.ipm;
  end if;
  if h.kategori <> 'Sangat Tinggi' then
    raise exception 'KASUS MAX kategori salah: %', h.kategori;
  end if;
  raise notice 'OK kasus max: TKM=% kategori=%', h.tkm_individu, h.kategori;

  -- ── kasus 2
  v_r := kirim_survei(v_inst, v_min);
  select * into h from hasil_skor where respons_id = v_r;
  if h.tkm_individu <> 27.63 or h.nilai_pra <> 25 or h.nilai_saat <> 25
     or h.nilai_pasca <> 32.50 or h.ipm <> 27.50 then
    raise exception 'KASUS MIN salah: tkm=% pra=% saat=% pasca=% ipm=%',
      h.tkm_individu, h.nilai_pra, h.nilai_saat, h.nilai_pasca, h.ipm;
  end if;
  raise notice 'OK kasus min: TKM=% pasca=% (reverse Q62 benar)', h.tkm_individu, h.nilai_pasca;

  -- ── kasus 3: penyaring gagal harus ditolak dan tidak disimpan
  select count(*) into v_jumlah from respons_survei;
  begin
    v_r := kirim_survei(v_inst, v_gagal);
    raise exception 'KASUS PENYARING: seharusnya ditolak';
  exception when others then
    if sqlerrm like 'KASUS PENYARING%' then raise; end if;
  end;
  if (select count(*) from respons_survei) <> v_jumlah then
    raise exception 'KASUS PENYARING: baris tetap tersimpan';
  end if;
  raise notice 'OK kasus penyaring: ditolak dan tidak disimpan';

  -- ── agregat publik
  select n, tkm into v_n, v_tkm from tkm_ringkasan(null, null, null, null, null, null, null);
  if v_n <> 2 then raise exception 'AGREGAT: n=% seharusnya 2', v_n; end if;
  if v_tkm <> 62.51 then raise exception 'AGREGAT: tkm=% seharusnya 62.51', v_tkm; end if;
  raise notice 'OK agregat: n=% tkm=%', v_n, v_tkm;

  select r.demografi->>'usia' into v_usia
    from respons_survei r join hasil_skor h2 on h2.respons_id = r.id limit 1;

  select n into v_n from tkm_ringkasan(null, null, null, v_usia, null, null, null);
  if v_n <> 2 then raise exception 'FILTER demografi salah: n=%', v_n; end if;
  raise notice 'OK filter demografi (%): n=%', v_usia, v_n;

  select n into v_n from tkm_ringkasan(null, v_kab, null, null, null, null, null);
  if v_n <> 2 then raise exception 'FILTER kabupaten salah: n=%', v_n; end if;
  raise notice 'OK filter kabupaten: n=%', v_n;
end $$;

-- ── RLS: anon tidak boleh menyentuh data mentah
set local role anon;
do $$
begin
  perform count(*) from hasil_skor;
  raise exception 'GAGAL: anon bisa membaca hasil_skor';
exception when insufficient_privilege then
  raise notice 'OK: anon ditolak dari hasil_skor';
end $$;
do $$
begin
  perform count(*) from respons_survei;
  raise exception 'GAGAL: anon bisa membaca respons_survei';
exception when insufficient_privilege then
  raise notice 'OK: anon ditolak dari respons_survei';
end $$;
reset role;

-- ── RLS: pengelola tidak melihat berita acara taman baca lain
insert into taman_baca (id, nama, status_verifikasi, aktif)
values ('00000000-0000-0000-0000-0000000000c1', 'TB Uji A', 'terverifikasi', true),
       ('00000000-0000-0000-0000-0000000000c2', 'TB Uji B', 'terverifikasi', true);

insert into pengelola_taman_baca (user_id, taman_baca_id)
values ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000c1');

insert into berita_acara (judul, tanggal_kegiatan, lokasi_teks, uraian, status,
                          penulis_id, published_at, taman_baca_id)
values ('BA TB A', current_date, 'Cirebon', 'uraian', 'terpublikasi',
        '00000000-0000-0000-0000-0000000000a1', now(), '00000000-0000-0000-0000-0000000000c1'),
       ('BA TB B', current_date, 'Cirebon', 'uraian', 'terpublikasi',
        '00000000-0000-0000-0000-0000000000a1', now(), '00000000-0000-0000-0000-0000000000c2');

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b1', true);

do $$
declare v_n int;
begin
  select count(*) into v_n from berita_acara where judul like 'BA TB%';
  if v_n <> 2 then raise exception 'RLS pengelola: lihat % BA, seharusnya 2 (semua terpublikasi)', v_n; end if;

  update berita_acara set judul = 'DICURI' where judul = 'BA TB B';
  if found then raise exception 'GAGAL: pengelola bisa mengubah BA taman baca lain'; end if;
  raise notice 'OK: pengelola tidak bisa mengubah BA taman baca lain';

  update berita_acara set judul = 'BA TB A (revisi)' where judul = 'BA TB A';
  if not found then raise exception 'GAGAL: pengelola tidak bisa mengubah BA miliknya'; end if;
  raise notice 'OK: pengelola bisa mengubah BA miliknya';
end $$;
reset role;

-- ── RLS: anon hanya melihat berita acara terpublikasi
insert into berita_acara (judul, tanggal_kegiatan, lokasi_teks, uraian, status, penulis_id)
values ('BA Draft', current_date, 'Cirebon', 'uraian', 'draft',
        '00000000-0000-0000-0000-0000000000a1');

set local role anon;
do $$
declare v_n int;
begin
  select count(*) into v_n from berita_acara where status = 'draft';
  if v_n <> 0 then raise exception 'GAGAL: anon melihat draft'; end if;
  select count(*) into v_n from berita_acara;
  if v_n <> 2 then raise exception 'GAGAL: anon melihat % BA, seharusnya 2 terpublikasi', v_n; end if;
  raise notice 'OK: anon hanya melihat 2 berita acara terpublikasi';
end $$;
reset role;

rollback;
\echo 'SEMUA UJI SKOR + RLS LULUS'
