-- 0009_fix_jaga_instrumen.sql
-- Perbaikan: plpgsql galat 42703 karena new.pertanyaan_id dibaca pada tabel pertanyaan.
create or replace function jaga_instrumen_terpakai()
returns trigger language plpgsql set search_path = public as $$
declare v_inst uuid;
begin
  if tg_table_name = 'opsi_jawaban' then
    select instrumen_id into v_inst from pertanyaan
     where id = case when tg_op = 'DELETE' then old.pertanyaan_id else new.pertanyaan_id end;
  else
    v_inst := case when tg_op = 'DELETE' then old.instrumen_id else new.instrumen_id end;
  end if;

  if v_inst is not null and instrumen_punya_respons(v_inst) then
    raise exception 'Instrumen sudah punya respons. Buat versi baru sebelum mengubah pertanyaan.';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
