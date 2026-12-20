-- 0012_publikasi_tkm.sql
-- Gerbang publikasi nilai TKM: nilai agregat baru tampil di halaman publik
-- setelah admin menyetujui. Data survei tetap dihitung otomatis seperti biasa.
begin;

create table if not exists publikasi_tkm (
  id            boolean primary key default true check (id),
  tampil_publik boolean not null default false,
  diubah_oleh   uuid references profiles(id),
  diubah_pada   timestamptz not null default now()
);

insert into publikasi_tkm (id) values (true) on conflict (id) do nothing;

alter table publikasi_tkm enable row level security;

drop policy if exists publikasi_baca on publikasi_tkm;
create policy publikasi_baca on publikasi_tkm for select using (true);

grant select on publikasi_tkm to anon, authenticated;

create or replace function atur_publikasi_tkm(p_tampil boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Akses ditolak'; end if;
  update publikasi_tkm
     set tampil_publik = p_tampil,
         diubah_oleh = auth.uid(),
         diubah_pada = now()
   where id;
end $$;

revoke execute on function atur_publikasi_tkm(boolean) from public, anon;
grant execute on function atur_publikasi_tkm(boolean) to authenticated;

commit;
