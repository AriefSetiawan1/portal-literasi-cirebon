-- 0015_tautan_pengelola_pengajuan.sql — pengajuan taman baca baru harus menautkan pengelola.
-- Temuan: review_pengajuan() membuat baris taman_baca dan mengisi target_id, tetapi
-- tidak pernah menulis pengelola_taman_baca, sehingga akun pengelola tidak bisa
-- mengakses taman baca yang baru disetujui.
begin;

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
        insert into pengelola_taman_baca (user_id, taman_baca_id)
        values (v_pg.pengelola_id, v_new)
        on conflict do nothing;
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

-- Perbaiki pengajuan yang sudah terlanjur disetujui: taman baca yang dibuat oleh
-- pengelola lewat pengajuan harus tertaut ke akun tersebut.
insert into pengelola_taman_baca (user_id, taman_baca_id)
select distinct p.pengelola_id, p.target_id
  from pengajuan p
  join taman_baca tb on tb.id = p.target_id and tb.created_by = p.pengelola_id
 where p.tipe = 'taman_baca'
   and p.status = 'disetujui'
   and p.target_id is not null
on conflict (user_id, taman_baca_id) do nothing;

commit;
