-- 0010_batal_versi.sql
-- Batalkan versi instrumen yang belum menerima respons: hapus versi aktif,
-- lalu aktifkan versi sebelumnya.
create or replace function instrumen_batalkan(p_instrumen uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_inst instrumen; v_lama uuid; v_n bigint;
begin
  if not is_admin() then raise exception 'Akses ditolak'; end if;

  select * into v_inst from instrumen where id = p_instrumen for update;
  if not found then raise exception 'Instrumen tidak ditemukan'; end if;
  if not v_inst.aktif then raise exception 'Instrumen ini bukan versi aktif.'; end if;

  select count(*) into v_n from respons_survei where instrumen_id = p_instrumen;
  if v_n > 0 then
    raise exception 'Versi ini sudah menerima % respons, tidak bisa dibatalkan.', v_n;
  end if;

  select id into v_lama from instrumen
   where periode_id = v_inst.periode_id and versi < v_inst.versi
   order by versi desc limit 1;
  if v_lama is null then raise exception 'Ini versi pertama; tidak ada versi sebelumnya.'; end if;

  delete from rule_version where instrumen_id = p_instrumen;
  delete from pertanyaan where instrumen_id = p_instrumen;
  delete from instrumen where id = p_instrumen;
  update instrumen set aktif = true where id = v_lama;

  return v_lama;
end $$;

grant execute on function instrumen_batalkan(uuid) to authenticated;
