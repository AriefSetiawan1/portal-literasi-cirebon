# -*- coding: utf-8 -*-
"""Emit db/migrations/0005_seed_instrumen.sql dari satu tabel data.

Ganti teks placeholder di QUESTIONS saat dokumen kuesioner TKM tersedia,
lalu jalankan ulang: python db/seed_instrumen.py
"""
import json, os

LIKERT = [("Sangat Tidak Setuju", 1), ("Tidak Setuju", 2),
          ("Setuju", 3), ("Sangat Setuju", 4)]
FREKUENSI = [("Tidak Pernah", 1), ("Jarang", 2), ("Sering", 3), ("Selalu", 4)]
YA_TIDAK = [("Ya", 1), ("Tidak", 0)]

# (kode, nomor_tampil, teks, tipe, peran, kunci, dimensi, is_reverse, opsi)
Q = []


def add(kode, nomor, teks, tipe, peran, opsi, kunci=None, dimensi=None, rev=False):
    Q.append(dict(kode=kode, nomor=nomor, teks=teks, tipe=tipe, peran=peran,
                  kunci=kunci, dimensi=dimensi, rev=rev, opsi=opsi))


# ── penyaring
add("Q1", 1, "Apakah Anda berusia 15 tahun atau lebih?", "pilihan", "penyaring", YA_TIDAK)
add("Q2", 2, "Dalam 3 bulan terakhir, apakah Anda membaca bahan bacaan "
             "(cetak maupun digital)?", "pilihan", "penyaring", YA_TIDAK)

# ── demografi & tambahan (tidak masuk skor)
add("Q3", 3, "Berapa usia Anda?", "pilihan", "demografi",
    [("15–19 tahun", 0), ("20–24 tahun", 0), ("25–34 tahun", 0), ("35–44 tahun", 0),
     ("45–54 tahun", 0), ("55–64 tahun", 0), ("65 tahun atau lebih", 0)], kunci="usia")
add("Q4", 4, "Apa jenis kelamin Anda?", "pilihan", "demografi",
    [("Laki-laki", 0), ("Perempuan", 0)], kunci="jenis_kelamin")
add("Q5", 5, "Apa pendidikan terakhir yang Anda tamatkan?", "pilihan", "demografi",
    [("SD/sederajat", 0), ("SMP/sederajat", 0), ("SMA/SMK/sederajat", 0),
     ("Diploma (D1–D3)", 0), ("Sarjana (S1)", 0), ("Pascasarjana (S2/S3)", 0)],
    kunci="pendidikan")
add("Q6", 6, "Apa pekerjaan utama Anda?", "pilihan", "demografi",
    [("Pelajar/mahasiswa", 0), ("ASN/TNI/Polri", 0), ("Pegawai swasta", 0),
     ("Wiraswasta/pedagang", 0), ("Petani/nelayan", 0), ("Buruh", 0),
     ("Ibu rumah tangga", 0), ("Tidak bekerja", 0), ("Lainnya", 0)], kunci="pekerjaan")
add("Q7", 7, "Dari provinsi mana Anda berasal?", "pilihan", "demografi",
    [("Jawa Barat", 0), ("DKI Jakarta", 0), ("Banten", 0), ("Jawa Tengah", 0),
     ("Jawa Timur", 0), ("Lainnya", 0)], kunci="provinsi")
add("Q8", 8, "Dari kabupaten/kota mana Anda berasal?", "pilihan", "demografi",
    [("Kabupaten Cirebon", 0), ("Kota Cirebon", 0), ("Lainnya", 0)], kunci="kabkota")
add("Q8b", 8, "Dari kecamatan mana Anda berasal?", "wilayah", "demografi", [], kunci="kecamatan")
add("Q9a", 9, "Apa tujuan utama Anda membaca?", "pilihan", "demografi",
    [("Hiburan", 0), ("Informasi/berita", 0), ("Pendidikan", 0),
     ("Pekerjaan", 0), ("Lainnya", 0)], kunci="tujuan_membaca")
add("Q9b", 9, "Layanan literasi apa yang biasa Anda gunakan?", "pilihan", "demografi",
    [("Perpustakaan", 0), ("Taman baca", 0), ("Toko buku", 0),
     ("Media digital/internet", 0), ("Lainnya", 0)], kunci="akses_layanan")
add("Q10", 10, "Berapa jarak rumah Anda ke perpustakaan atau taman baca terdekat?",
    "pilihan", "demografi",
    [("Kurang dari 1 km", 0), ("1–3 km", 0), ("3–5 km", 0), ("Lebih dari 5 km", 0)],
    kunci="jarak_perpustakaan")

# ── indikator inti TKM
add("Q11", 11, "Berapa lama Anda membaca dalam satu hari?", "pilihan", "indikator_inti",
    [("1–59 menit", 1), ("1 jam–1 jam 59 menit", 2),
     ("2 jam–2 jam 59 menit", 3), ("3 jam atau lebih", 4)])
add("Q12", 12, "Berapa kali Anda membaca dalam satu minggu?", "pilihan", "indikator_inti",
    [("1–2 kali", 1), ("3–4 kali", 2), ("5–6 kali", 3), ("Lebih dari 6 kali", 4)])
add("Q13", 13, "Berapa jumlah bahan bacaan yang Anda baca dalam 3 bulan terakhir?",
    "pilihan", "indikator_inti",
    [("1–2 bahan", 1), ("3–4 bahan", 2), ("5–6 bahan", 3), ("Lebih dari 6 bahan", 4)])

# ── dimensi: 32 pra, 16 saat, 10 pasca
for n in range(14, 46):
    kode = "Q%d" % n
    opsi = FREKUENSI if 24 <= n <= 27 else LIKERT
    rev = (n == 62)
    teks = ("[ISI] Item %s — teks pertanyaan menyusul dari kuesioner TKM." % kode)
    if rev:
        teks = ("Setelah membaca, saya tidak merasa perlu mencari informasi tambahan "
                "melalui perpustakaan")
    add(kode, n, teks, "likert", "dimensi", opsi, dimensi="pra", rev=rev)
for n in range(46, 62):
    add("Q%d" % n, n, "[ISI] Item Q%d — teks pertanyaan menyusul dari kuesioner TKM." % n,
        "likert", "dimensi", LIKERT, dimensi="saat")
for n in range(62, 72):
    rev = (n == 62)
    teks = ("Setelah membaca, saya tidak merasa perlu mencari informasi tambahan "
            "melalui perpustakaan") if rev else (
        "[ISI] Item Q%d — teks pertanyaan menyusul dari kuesioner TKM." % n)
    add("Q%d" % n, n, teks, "likert", "dimensi", LIKERT, dimensi="pasca", rev=rev)

assert len(Q) == 73, len(Q)
assert len([q for q in Q if q["dimensi"] == "pra"]) == 32
assert len([q for q in Q if q["dimensi"] == "saat"]) == 16
assert len([q for q in Q if q["dimensi"] == "pasca"]) == 10
assert sum(1 for q in Q if q["rev"]) == 1 and [q["kode"] for q in Q if q["rev"]] == ["Q62"]


def esc(s):
    return s.replace("'", "''")


rows = ",\n".join(
    "    (v_inst,'%s',%d,'%s','%s','%s',%s,%s,%s,%d,%s,%d)"
    % (q["kode"], q["nomor"], esc(q["teks"]), q["tipe"], q["peran"],
       ("'%s'" % q["kunci"]) if q["kunci"] else "null",
       ("'%s'" % q["dimensi"]) if q["dimensi"] else "null",
       "true" if q["rev"] else "false", 4, "true", Q.index(q) + 1)
    for q in Q)

opts = ",\n".join(
    "    ('%s','%s',%d,%d)" % (q["kode"], esc(lbl), sk, i + 1)
    for q in Q for i, (lbl, sk) in enumerate(q["opsi"]))

INTERVAL = json.dumps([[0, 20, "Sangat Rendah"], [20.01, 40, "Rendah"],
                       [40.01, 60, "Sedang"], [60.01, 80, "Tinggi"],
                       [80.01, 100, "Sangat Tinggi"]], ensure_ascii=False)

sql = f"""-- 0005_seed_instrumen.sql — DIGENERATE oleh db/seed_instrumen.py
-- Jangan edit manual; ubah tabel QUESTIONS di generator lalu jalankan ulang.
begin;

do $$
declare v_periode uuid; v_inst uuid;
begin
  select id into v_periode from periode_survei where status = 'aktif' limit 1;
  if v_periode is null then
    insert into periode_survei (nama, tahun, tanggal_mulai, tanggal_selesai, status)
    values ('Survei TKM 2026', 2026, '2026-01-01', '2026-12-31', 'aktif')
    returning id into v_periode;
  end if;

  select id into v_inst from instrumen
   where periode_id = v_periode order by versi desc limit 1;
  if v_inst is null then
    insert into instrumen (periode_id, nama, versi, aktif)
    values (v_periode, 'Kuesioner TKM 71 Soal', 1, true)
    returning id into v_inst;
  end if;

  insert into pertanyaan (instrumen_id, kode_soal, nomor_tampil, teks, tipe,
                          peran, kunci, dimensi, is_reverse, skala_max, wajib, urutan)
  values
{rows}
  on conflict (instrumen_id, kode_soal) do nothing;

  insert into opsi_jawaban (pertanyaan_id, label, skor, urutan)
  select p.id, o.label, o.skor, o.urutan
    from (values
{opts}
    ) as o(kode, label, skor, urutan)
    join pertanyaan p on p.instrumen_id = v_inst and p.kode_soal = o.kode
  on conflict (pertanyaan_id, urutan) do nothing;

  insert into rule_version (instrumen_id, versi, bobot, interval_kategori, min_responden_n)
  values (v_inst, 1, '{{"dm":0.30,"fm":0.30,"jbb":0.40}}'::jsonb,
          '{INTERVAL}'::jsonb, 30)
  on conflict (instrumen_id, versi) do nothing;

  -- snapshot instrumen untuk reproducibility (FR-IN4)
  update rule_version rv
     set snapshot = (
       select jsonb_agg(jsonb_build_object(
                'kode', p.kode_soal, 'teks', p.teks, 'tipe', p.tipe,
                'peran', p.peran, 'dimensi', p.dimensi,
                'is_reverse', p.is_reverse, 'skala_max', p.skala_max,
                'opsi', (select jsonb_agg(jsonb_build_object('label', o.label, 'skor', o.skor)
                                          order by o.urutan)
                           from opsi_jawaban o where o.pertanyaan_id = p.id))
              order by p.urutan)
         from pertanyaan p where p.instrumen_id = v_inst)
   where rv.instrumen_id = v_inst and rv.snapshot is null;
end $$;

commit;
"""

here = os.path.dirname(os.path.abspath(__file__))
open(os.path.join(here, "migrations", "0005_seed_instrumen.sql"), "w",
     encoding="utf-8").write(sql)
print("pertanyaan:", len(Q), "| opsi:", sum(len(q["opsi"]) for q in Q))
