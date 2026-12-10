-- 0004_seed_wilayah.sql — wilayah administratif untuk filter dashboard
begin;

insert into wilayah (tipe, nama)
values ('kabupaten_kota', 'Kabupaten Cirebon')
on conflict (nama) where parent_id is null do nothing;

insert into wilayah (tipe, nama)
values ('kabupaten_kota', 'Kota Cirebon')
on conflict (nama) where parent_id is null do nothing;

-- 40 kecamatan Kabupaten Cirebon
insert into wilayah (tipe, nama, parent_id)
select 'kecamatan', k, w.id
  from unnest(array[
    'Arjawinangun','Astanajapura','Babakan','Beber','Ciwaringin','Depok',
    'Dukupuntang','Gebang','Gegesik','Gempol','Greged','Gunung Jati','Jamblang',
    'Kaliwedi','Kapetakan','Karangsembung','Karangwareng','Kedawung','Klangenan',
    'Lemahabang','Losari','Mundu','Pabedilan','Pabuaran','Palimanan','Pangenan',
    'Panguragan','Pasaleman','Patokbeusi','Plered','Plumbon','Sedong','Sumber',
    'Suranenggala','Susukan','Susukan Lebak','Talun','Tengahtani','Waled','Weru'
  ]) as k
  join wilayah w on w.nama = 'Kabupaten Cirebon' and w.parent_id is null
on conflict (parent_id, nama) where parent_id is not null do nothing;

-- 5 kecamatan Kota Cirebon
insert into wilayah (tipe, nama, parent_id)
select 'kecamatan', k, w.id
  from unnest(array['Harjamukti','Lemahwungkuk','Pekalipan','Kejaksan','Kesambi']) as k
  join wilayah w on w.nama = 'Kota Cirebon' and w.parent_id is null
on conflict (parent_id, nama) where parent_id is not null do nothing;

commit;
