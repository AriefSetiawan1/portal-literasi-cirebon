-- 0017_rumus_tkm_fase.sql
-- Rumus TKM terbaru memakai tiga fase aktivitas membaca:
-- Pra-membaca 15%, Saat membaca 50%, Pascamembaca 35%.
-- Bobot lama FM/DM/JBB tidak lagi dipakai untuk TKM individu.
begin;

create or replace function hitung_skor(p_respons uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_r    respons_survei;
  v_rule rule_version;
  v_s_pra numeric; v_s_saat numeric; v_s_pasca numeric;
  v_n_pra int; v_n_saat int; v_n_pasca int;
  v_pra numeric; v_saat numeric; v_pasca numeric;
  v_tkm numeric; v_ipm numeric;
  b_pra numeric; b_saat numeric; b_pasca numeric;
begin
  select * into v_r from respons_survei where id = p_respons;
  if not found then raise exception 'Respons % tidak ditemukan', p_respons; end if;
  select * into v_rule from rule_version where id = v_r.rule_version_id;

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

  v_pra   := case when v_n_pra   > 0 then round(v_s_pra   / (v_n_pra   * 4) * 100, 2) end;
  v_saat  := case when v_n_saat  > 0 then round(v_s_saat  / (v_n_saat  * 4) * 100, 2) end;
  v_pasca := case when v_n_pasca > 0 then round(v_s_pasca / (v_n_pasca * 4) * 100, 2) end;

  b_pra   := coalesce((v_rule.bobot->>'pra')::numeric, 0.15);
  b_saat  := coalesce((v_rule.bobot->>'saat')::numeric, 0.50);
  b_pasca := coalesce((v_rule.bobot->>'pasca')::numeric, 0.35);

  v_tkm := round(
      b_pra   * coalesce(v_pra, 0)
    + b_saat  * coalesce(v_saat, 0)
    + b_pasca * coalesce(v_pasca, 0), 2);

  v_ipm := round((coalesce(v_pra,0) + coalesce(v_saat,0) + coalesce(v_pasca,0))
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

update rule_version
   set bobot = '{"pra":0.15,"saat":0.50,"pasca":0.35}'::jsonb;

do $$
declare
  r record;
begin
  for r in select respons_id from hasil_skor loop
    perform hitung_skor(r.respons_id);
  end loop;
end $$;

commit;
