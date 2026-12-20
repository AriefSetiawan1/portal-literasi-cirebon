-- 0014_buang_respons_tidak_layak.sql
-- Respons yang tidak memenuhi syarat penyaring tidak disimpan sama sekali.
-- Status disederhanakan menjadi valid / tidak_lengkap (tidak_lengkap = cadangan).
begin;

delete from respons_survei where status <> 'valid';

alter table respons_survei drop constraint if exists respons_survei_status_check;
alter table respons_survei
  add constraint respons_survei_status_check
  check (status in ('valid','tidak_lengkap'));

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
    raise exception 'Anda belum memenuhi kriteria responden';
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

commit;
