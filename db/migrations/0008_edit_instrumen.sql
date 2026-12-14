-- 0008_edit_instrumen.sql
-- Editor instrumen di panel admin: klon versi + kunci integritas.
-- Instrumen yang sudah punya respons TIDAK boleh diubah di tempat; buat versi baru.

create or replace function instrumen_punya_respons(p_instrumen uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from respons_survei where instrumen_id = p_instrumen);
$$;

-- Instrumen baru (versi berikutnya) hasil salinan, lalu versi lama dinonaktifkan.
create or replace function instrumen_klon(p_instrumen uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_lama instrumen; v_baru uuid; v_versi int; v_p uuid; v_rule rule_version; r record;
begin
  if not is_admin() then raise exception 'Akses ditolak'; end if;
  select * into v_lama from instrumen where id = p_instrumen;
  if not found then raise exception 'Instrumen tidak ditemukan'; end if;

  select coalesce(max(versi), 0) + 1 into v_versi
    from instrumen where periode_id = v_lama.periode_id;

  insert into instrumen (periode_id, nama, versi, aktif)
  values (v_lama.periode_id, v_lama.nama, v_versi, true)
  returning id into v_baru;

  for r in select * from pertanyaan where instrumen_id = v_lama.id order by urutan loop
    insert into pertanyaan (instrumen_id, kode_soal, nomor_tampil, teks, tipe, peran,
                            kunci, dimensi, is_reverse, skala_max, wajib, urutan)
    values (v_baru, r.kode_soal, r.nomor_tampil, r.teks, r.tipe, r.peran,
            r.kunci, r.dimensi, r.is_reverse, r.skala_max, r.wajib, r.urutan)
    returning id into v_p;

    insert into opsi_jawaban (pertanyaan_id, label, skor, urutan)
    select v_p, label, skor, urutan from opsi_jawaban where pertanyaan_id = r.id;
  end loop;

  select * into v_rule from rule_version
   where instrumen_id = v_lama.id order by versi desc limit 1;
  if found then
    insert into rule_version (instrumen_id, versi, bobot, interval_kategori, min_responden_n, snapshot)
    values (v_baru, 1, v_rule.bobot, v_rule.interval_kategori, v_rule.min_responden_n, null);
  end if;

  update instrumen set aktif = false where id = v_lama.id;
  return v_baru;
end $$;

-- Cegah perubahan pertanyaan/opsi pada instrumen yang sudah menerima respons.
create or replace function jaga_instrumen_terpakai()
returns trigger language plpgsql set search_path = public as $$
declare v_inst uuid;
begin
  v_inst := case when tg_table_name = 'opsi_jawaban'
                 then (select instrumen_id from pertanyaan where id = coalesce(new.pertanyaan_id, old.pertanyaan_id))
                 else coalesce(new.instrumen_id, old.instrumen_id) end;
  if v_inst is not null and instrumen_punya_respons(v_inst) then
    raise exception 'Instrumen sudah punya respons. Buat versi baru sebelum mengubah pertanyaan.';
  end if;
  return coalesce(new, old);
end $$;

drop trigger if exists trg_jaga_pertanyaan on pertanyaan;
create trigger trg_jaga_pertanyaan before update or delete on pertanyaan
  for each row execute function jaga_instrumen_terpakai();

drop trigger if exists trg_jaga_opsi on opsi_jawaban;
create trigger trg_jaga_opsi before update or delete on opsi_jawaban
  for each row execute function jaga_instrumen_terpakai();

grant execute on function instrumen_punya_respons(uuid) to authenticated;
grant execute on function instrumen_klon(uuid) to authenticated;
