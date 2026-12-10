-- 0003_scoring.sql — rumus TKM, RPC publik, alur persetujuan
-- Semua skor dihitung di server (Postgres), bukan di aplikasi.

begin;

-- ─────────────────────────────────────────── helper kategori
create or replace function kategori_untuk(p_skor numeric, p_interval jsonb) returns text
language sql immutable as $$
  select e->>2
  from jsonb_array_elements(p_interval) e
  where p_skor >= (e->>0)::numeric and p_skor <= (e->>1)::numeric
  order by (e->>0)::numeric desc
  limit 1;
$$;

-- ─────────────────────────────────────────── hitung & simpan skor satu respons
create or replace function hitung_skor(p_respons uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_r    respons_survei;
  v_rule rule_version;
  v_dm int; v_fm int; v_jbb int;
  v_s_pra numeric; v_s_saat numeric; v_s_pasca numeric;
  v_n_pra int; v_n_saat int; v_n_pasca int;
  v_pra numeric; v_saat numeric; v_pasca numeric;
  v_tkm numeric; v_ipm numeric;
  b_dm numeric; b_fm numeric; b_jbb numeric;
begin
  select * into v_r from respons_survei where id = p_respons;
  if not found then raise exception 'Respons % tidak ditemukan', p_respons; end if;
  select * into v_rule from rule_version where id = v_r.rule_version_id;

  select j.skor_final into v_dm
    from jawaban_respons j join pertanyaan p on p.id = j.pertanyaan_id
   where j.respons_id = p_respons and p.kode_soal = 'Q11';
  select j.skor_final into v_fm
    from jawaban_respons j join pertanyaan p on p.id = j.pertanyaan_id
   where j.respons_id = p_respons and p.kode_soal = 'Q12';
  select j.skor_final into v_jbb
    from jawaban_respons j join pertanyaan p on p.id = j.pertanyaan_id
   where j.respons_id = p_respons and p.kode_soal = 'Q13';
  if v_dm is null or v_fm is null or v_jbb is null then
    raise exception 'Jawaban Q11/Q12/Q13 tidak lengkap untuk respons %', p_respons;
  end if;

  select coalesce(sum(j.skor_final),0), count(*)
    into v_s_pra, v_n_pra
    from jawaban_respons j join pertanyaan p on p.id = j.pertanyaan_id
   where j.respons_id = p_respons and p.dimensi = 'pra';
  select coalesce(sum(j.skor_final),0), count(*)
    into v_s_saat, v_n_saat
    from jawaban_respons j join pertanyaan p on p.id = j.pertanyaan_id
   where j.respons_id = p_respons and p.dimensi = 'saat';
  select coalesce(sum(j.skor_final),0), count(*)
    into v_s_pasca, v_n_pasca
    from jawaban_respons j join pertanyaan p on p.id = j.pertanyaan_id
   where j.respons_id = p_respons and p.dimensi = 'pasca';

  b_dm  := coalesce((v_rule.bobot->>'dm')::numeric, 0.30);
  b_fm  := coalesce((v_rule.bobot->>'fm')::numeric, 0.30);
  b_jbb := coalesce((v_rule.bobot->>'jbb')::numeric, 0.40);

  v_tkm := round(
      b_fm  * (v_fm::numeric  / 4 * 100)
    + b_dm  * (v_dm::numeric  / 4 * 100)
    + b_jbb * (v_jbb::numeric / 4 * 100), 2);

  v_pra   := case when v_n_pra   > 0 then round(v_s_pra   / (v_n_pra   * 4) * 100, 2) end;
  v_saat  := case when v_n_saat  > 0 then round(v_s_saat  / (v_n_saat  * 4) * 100, 2) end;
  v_pasca := case when v_n_pasca > 0 then round(v_s_pasca / (v_n_pasca * 4) * 100, 2) end;
  v_ipm   := round((coalesce(v_pra,0) + coalesce(v_saat,0) + coalesce(v_pasca,0))
                   / nullif((v_pra is not null)::int + (v_saat is not null)::int
                          + (v_pasca is not null)::int, 0), 2);

  insert into hasil_skor (respons_id, rule_version_id, tkm_individu,
                          nilai_pra, nilai_saat, nilai_pasca, ipm, kategori)
  values (p_respons, v_rule.id, v_tkm, v_pra, v_saat, v_pasca, v_ipm,
          kategori_untuk(v_tkm, v_rule.interval_kategori))
  on conflict (respons_id) do update
    set tkm_individu = excluded.tkm_individu,
        nilai_pra = excluded.nilai_pra,
        nilai_saat = excluded.nilai_saat,
        nilai_pasca = excluded.nilai_pasca,
        ipm = excluded.ipm,
        kategori = excluded.kategori,
        rule_version_id = excluded.rule_version_id;
end $$;

-- ─────────────────────────────────────────── terima survei (anon)
create or replace function kirim_survei(
  p_instrumen uuid,
  p_jawaban   jsonb,
  p_demografi jsonb default '{}'::jsonb
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_inst instrumen; v_periode periode_survei; v_rule rule_version;
  v_respons uuid; v_item jsonb; v_p pertanyaan; v_opsi opsi_jawaban;
  v_missing int; v_wilayah uuid; v_lolos boolean := true;
  v_demografi jsonb := '{}'::jsonb; v_label text; v_skor int;
begin
  select * into v_inst from instrumen where id = p_instrumen and aktif;
  if not found then raise exception 'Instrumen survei tidak aktif'; end if;
  select * into v_periode from periode_survei
   where id = v_inst.periode_id and status = 'aktif';
  if not found then raise exception 'Periode survei tidak aktif'; end if;
  select * into v_rule from rule_version
   where instrumen_id = v_inst.id order by versi desc limit 1;
  if not found then raise exception 'Aturan penilaian belum tersedia'; end if;
  if jsonb_typeof(p_jawaban) is distinct from 'array' then
    raise exception 'Format jawaban tidak valid';
  end if;

  -- penyaring: opsi berskor 0 berarti "Tidak"
  select o.skor into v_skor
    from jsonb_array_elements(p_jawaban) e
    join pertanyaan p on p.instrumen_id = v_inst.id and p.kode_soal = e->>'kode_soal'
    join opsi_jawaban o on o.id = nullif(e->>'opsi_id','')::uuid and o.pertanyaan_id = p.id
   where p.peran = 'penyaring' and o.skor = 0
   limit 1;
  if found then v_lolos := false; end if;

  if not v_lolos then
    insert into respons_survei (periode_id, instrumen_id, rule_version_id,
                                lolos_penyaring, status)
    values (v_periode.id, v_inst.id, v_rule.id, false, 'tidak_lolos_penyaring')
    returning id into v_respons;
    return v_respons;
  end if;

  select count(*) into v_missing
    from pertanyaan p
   where p.instrumen_id = v_inst.id and p.wajib
     and not exists (select 1 from jsonb_array_elements(p_jawaban) e
                      where e->>'kode_soal' = p.kode_soal);
  if v_missing > 0 then
    raise exception 'Masih ada % pertanyaan wajib yang belum dijawab', v_missing;
  end if;

  insert into respons_survei (periode_id, instrumen_id, rule_version_id,
                              lolos_penyaring, status, demografi)
  values (v_periode.id, v_inst.id, v_rule.id, true, 'valid', p_demografi)
  returning id into v_respons;

  for v_item in select * from jsonb_array_elements(p_jawaban) loop
    select * into v_p from pertanyaan
     where instrumen_id = v_inst.id and kode_soal = v_item->>'kode_soal';
    if not found then
      raise exception 'Kode soal % tidak dikenal', v_item->>'kode_soal';
    end if;

    if v_p.tipe = 'wilayah' then
      v_wilayah := nullif(v_item->>'nilai_wilayah','')::uuid;
      if v_wilayah is not null then
        perform 1 from wilayah where id = v_wilayah and tipe = 'kecamatan';
        if not found then raise exception 'Wilayah asal tidak valid'; end if;
        update respons_survei set wilayah_id = v_wilayah where id = v_respons;
      end if;
      insert into jawaban_respons (respons_id, pertanyaan_id, nilai_wilayah)
      values (v_respons, v_p.id, v_wilayah);
      continue;
    end if;

    select * into v_opsi from opsi_jawaban
     where id = nullif(v_item->>'opsi_id','')::uuid and pertanyaan_id = v_p.id;
    if not found then
      raise exception 'Opsi jawaban untuk % tidak valid', v_p.kode_soal;
    end if;

    insert into jawaban_respons (respons_id, pertanyaan_id, opsi_id, skor_mentah, skor_final)
    values (v_respons, v_p.id, v_opsi.id, v_opsi.skor,
            case when v_p.is_reverse then (v_p.skala_max + 1) - v_opsi.skor
                 else v_opsi.skor end);

    if v_p.peran = 'demografi' and v_p.kunci is not null then
      v_demografi := v_demografi || jsonb_build_object(v_p.kunci, v_opsi.label);
    end if;
  end loop;

  update respons_survei set demografi = v_demografi where id = v_respons;
  perform hitung_skor(v_respons);
  return v_respons;
end $$;

-- ─────────────────────────────────────────── agregat publik
create or replace function tkm_ringkasan(
  p_periode uuid default null,
  p_kabupaten uuid default null,
  p_kecamatan uuid default null,
  p_usia text default null,
  p_jenis_kelamin text default null,
  p_pendidikan text default null,
  p_pekerjaan text default null
) returns table (
  n bigint, tkm numeric, nilai_pra numeric, nilai_saat numeric,
  nilai_pasca numeric, ipm numeric, kategori text, label text
) language sql stable security definer set search_path = public as $$
  with dasar as (
    select h.*, r.periode_id
      from hasil_skor h
      join respons_survei r on r.id = h.respons_id
     where r.status = 'valid'
       and (p_periode       is null or r.periode_id = p_periode)
       and (p_kecamatan     is null or r.wilayah_id = p_kecamatan)
       and (p_kabupaten     is null or r.wilayah_id in
              (select id from wilayah where parent_id = p_kabupaten))
       and (p_usia          is null or r.demografi->>'usia' = p_usia)
       and (p_jenis_kelamin is null or r.demografi->>'jenis_kelamin' = p_jenis_kelamin)
       and (p_pendidikan    is null or r.demografi->>'pendidikan' = p_pendidikan)
       and (p_pekerjaan     is null or r.demografi->>'pekerjaan' = p_pekerjaan)
  ), ag as (
    select count(*) as n,
           round(avg(tkm_individu), 2) as tkm,
           round(avg(nilai_pra), 2)  as pra,
           round(avg(nilai_saat), 2) as saat,
           round(avg(nilai_pasca), 2) as pasca,
           round(avg(ipm), 2) as ipm
      from dasar
  ), rl as (
    select rv.interval_kategori, rv.min_responden_n
      from rule_version rv
     where p_periode is null
        or rv.instrumen_id in (select id from instrumen where periode_id = p_periode)
     order by rv.versi desc limit 1
  )
  select ag.n, ag.tkm, ag.pra, ag.saat, ag.pasca, ag.ipm,
         kategori_untuk(ag.tkm, rl.interval_kategori),
         case when ag.n > 0 and ag.n < coalesce(rl.min_responden_n, 30)
              then 'Sampel terbatas (belum representatif)' end
    from ag left join rl on true;
$$;

create or replace function tkm_per_kecamatan(p_periode uuid default null)
returns table (wilayah_id uuid, nama text, n bigint, tkm numeric, kategori text, label text)
language sql stable security definer set search_path = public as $$
  with dasar as (
    select r.wilayah_id, h.tkm_individu
      from hasil_skor h join respons_survei r on r.id = h.respons_id
     where r.status = 'valid' and r.wilayah_id is not null
       and (p_periode is null or r.periode_id = p_periode)
  ), ag as (
    select d.wilayah_id, count(*) n, round(avg(d.tkm_individu),2) tkm
      from dasar d group by d.wilayah_id
  ), rl as (
    select rv.interval_kategori, rv.min_responden_n from rule_version rv
     where p_periode is null
        or rv.instrumen_id in (select id from instrumen where periode_id = p_periode)
     order by rv.versi desc limit 1
  )
  select w.id, w.nama, ag.n, ag.tkm,
         kategori_untuk(ag.tkm, rl.interval_kategori),
         case when ag.n < coalesce(rl.min_responden_n,30)
              then 'Sampel terbatas (belum representatif)' end
    from ag join wilayah w on w.id = ag.wilayah_id
    cross join rl
   order by ag.tkm desc nulls last;
$$;

create or replace function tkm_tren()
returns table (periode_id uuid, nama text, tahun int, n bigint, tkm numeric, kategori text)
language sql stable security definer set search_path = public as $$
  with dasar as (
    select r.periode_id, h.tkm_individu
      from hasil_skor h join respons_survei r on r.id = h.respons_id
     where r.status = 'valid'
  ), ag as (
    select d.periode_id, count(*) n, round(avg(d.tkm_individu),2) tkm
      from dasar d group by d.periode_id
  )
  select p.id, p.nama, p.tahun, ag.n, ag.tkm,
         (select kategori_untuk(ag.tkm, rv.interval_kategori)
            from rule_version rv
            join instrumen i on i.id = rv.instrumen_id
           where i.periode_id = p.id
           order by rv.versi desc limit 1)
    from ag join periode_survei p on p.id = ag.periode_id
   order by p.tahun, p.nama;
$$;

-- ─────────────────────────────────────────── statistik admin
create or replace function statistik_survei(p_periode uuid default null)
returns table (status text, jumlah bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Akses ditolak'; end if;
  return query
    select r.status, count(*)
      from respons_survei r
     where p_periode is null or r.periode_id = p_periode
     group by r.status;
end $$;

-- ─────────────────────────────────────────── persetujuan pengajuan
create or replace function review_pengajuan(p_id uuid, p_aksi text, p_catatan text default null)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_pg pengajuan; v_pl jsonb; v_new uuid;
begin
  if not is_admin() then raise exception 'Akses ditolak'; end if;
  if p_aksi not in ('disetujui','ditolak','perlu_revisi') then
    raise exception 'Aksi tidak dikenal: %', p_aksi;
  end if;

  select * into v_pg from pengajuan where id = p_id for update;
  if not found then raise exception 'Pengajuan tidak ditemukan'; end if;
  if v_pg.status <> 'menunggu' then
    raise exception 'Pengajuan sudah diproses (status %)', v_pg.status;
  end if;

  if p_aksi = 'disetujui' then
    v_pl := v_pg.payload;
    if v_pg.tipe = 'taman_baca' then
      if v_pg.target_id is null then
        insert into taman_baca (nama, alamat, kecamatan_id, lat, lng, deskripsi,
                                status_verifikasi, created_by)
        values (v_pl->>'nama', v_pl->>'alamat',
                nullif(v_pl->>'kecamatan_id','')::uuid,
                nullif(v_pl->>'lat','')::numeric,
                nullif(v_pl->>'lng','')::numeric,
                v_pl->>'deskripsi', 'terverifikasi', v_pg.pengelola_id)
        returning id into v_new;
        update pengajuan set target_id = v_new where id = p_id;
      else
        update taman_baca set
          nama      = coalesce(v_pl->>'nama', nama),
          alamat    = coalesce(v_pl->>'alamat', alamat),
          kecamatan_id = coalesce(nullif(v_pl->>'kecamatan_id','')::uuid, kecamatan_id),
          lat       = coalesce(nullif(v_pl->>'lat','')::numeric, lat),
          lng       = coalesce(nullif(v_pl->>'lng','')::numeric, lng),
          deskripsi = coalesce(v_pl->>'deskripsi', deskripsi),
          status_verifikasi = 'terverifikasi'
        where id = v_pg.target_id;
      end if;
    else
      if v_pg.target_id is null then
        insert into kegiatan_literasi (taman_baca_id, nama, mulai, selesai, deskripsi,
                                       status_verifikasi)
        values (nullif(v_pl->>'taman_baca_id','')::uuid, v_pl->>'nama',
                nullif(v_pl->>'mulai','')::timestamptz,
                nullif(v_pl->>'selesai','')::timestamptz,
                v_pl->>'deskripsi', 'terverifikasi')
        returning id into v_new;
        update pengajuan set target_id = v_new where id = p_id;
      else
        update kegiatan_literasi set
          nama      = coalesce(v_pl->>'nama', nama),
          mulai     = coalesce(nullif(v_pl->>'mulai','')::timestamptz, mulai),
          selesai   = coalesce(nullif(v_pl->>'selesai','')::timestamptz, selesai),
          deskripsi = coalesce(v_pl->>'deskripsi', deskripsi),
          status_verifikasi = 'terverifikasi'
        where id = v_pg.target_id;
      end if;
    end if;
  end if;

  update pengajuan
     set status = p_aksi, catatan_admin = p_catatan,
         reviewed_by = auth.uid(), reviewed_at = now()
   where id = p_id;

  insert into notifikasi (user_id, tipe, ref_id, pesan)
  values (v_pg.pengelola_id, 'pengajuan',
          p_id,
          case p_aksi
            when 'disetujui'    then 'Pengajuan Anda disetujui dan sudah terbit.'
            when 'ditolak'      then 'Pengajuan Anda ditolak.'
            else 'Pengajuan Anda perlu revisi.'
          end || coalesce(' Catatan: ' || p_catatan, ''));
end $$;

-- notifikasi otomatis ke admin saat pengajuan baru masuk
create or replace function notif_pengajuan_baru() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into notifikasi (user_id, tipe, ref_id, pesan)
  select p.id, 'pengajuan_baru', new.id,
         'Pengajuan baru (' || new.tipe || ') menunggu verifikasi.'
    from profiles p where p.role = 'admin' and p.is_active;
  return new;
end $$;

drop trigger if exists trg_notif_pengajuan on pengajuan;
create trigger trg_notif_pengajuan after insert on pengajuan
  for each row execute function notif_pengajuan_baru();

-- ─────────────────────────────────────────── grant RPC
revoke execute on function hitung_skor(uuid) from public, anon, authenticated;
revoke execute on function review_pengajuan(uuid, text, text) from public, anon;
grant  execute on function review_pengajuan(uuid, text, text) to authenticated;

grant execute on function kirim_survei(uuid, jsonb, jsonb) to anon, authenticated;
grant execute on function tkm_ringkasan(uuid, uuid, uuid, text, text, text, text) to anon, authenticated;
grant execute on function tkm_per_kecamatan(uuid) to anon, authenticated;
grant execute on function tkm_tren() to anon, authenticated;
grant execute on function statistik_survei(uuid) to authenticated;

commit;
