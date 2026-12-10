-- 0007_harden_signup.sql — tutup eskalasi peran lewat metadata pendaftaran.
--
-- Masalah: handle_new_user() mengambil `role` dari raw_user_meta_data, yang bisa
-- diisi sendiri oleh pendaftar (`signUp({ options: { data: { role: 'admin' } } })`).
-- Selama signup publik terbuka, siapa pun bisa lahir sebagai admin.
--
-- Aturan baru: akun baru SELALU 'pengelola' dan nonaktif. Peran dan aktivasi hanya
-- diberikan lewat service_role (scripts/seed-admin.mjs, panel /admin/akun).
begin;

create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, nama, role, is_active)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'nama', ''), split_part(new.email, '@', 1)),
    'pengelola',
    false
  )
  on conflict (id) do nothing;
  return new;
end $$;

commit;
