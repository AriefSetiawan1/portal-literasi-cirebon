# -*- coding: utf-8 -*-
"""Emit db/migrations/0005_seed_instrumen.sql dari satu tabel data.

Sumber teks: "Soal Survei TKM" (kuesioner resmi 71 nomor).
Ubah tabel PRA/SAAT/PASCA di bawah, lalu jalankan ulang: python db/seed_instrumen.py
"""
import json, os

# Skala resmi kuesioner hanya 4 titik (tanpa "Netral").
LIKERT = [("Sangat Tidak Setuju", 1), ("Tidak Setuju", 2),
          ("Setuju", 3), ("Sangat Setuju", 4)]
# Q24-Q27 menanyakan kuantitas/durasi; di form asli opsinya dropdown rentang.
FREKUENSI = [("Tidak Pernah", 1), ("Jarang", 2), ("Sering", 3), ("Selalu", 4)]
YA_TIDAK = [("Ya", 1), ("Tidak", 0)]

# (kode, nomor_tampil, teks, tipe, peran, kunci, dimensi, is_reverse, opsi)
Q = []


def add(kode, nomor, teks, tipe, peran, opsi, kunci=None, dimensi=None, rev=False):
    Q.append(dict(kode=kode, nomor=nomor, teks=teks, tipe=tipe, peran=peran,
                  kunci=kunci, dimensi=dimensi, rev=rev, opsi=opsi))


# ── penyaring
add("Q1", 1, "Apakah Anda berusia 15 tahun atau lebih?", "pilihan", "penyaring", YA_TIDAK)
add("Q2", 2, "Dalam 3 bulan terakhir, apakah Anda pernah membaca bahan bacaan?",
    "pilihan", "penyaring", YA_TIDAK)

# ── demografi & tambahan (tidak masuk skor)
add("Q3", 3, "Usia", "pilihan", "demografi",
    [("15–17 tahun", 0), ("18–24 tahun", 0), ("25–34 tahun", 0), ("35–44 tahun", 0),
     ("45–54 tahun", 0), ("55–64 tahun", 0), ("≥65 tahun", 0)], kunci="usia")
add("Q4", 4, "Jenis Kelamin", "pilihan", "demografi",
    [("Laki-laki", 0), ("Perempuan", 0)], kunci="jenis_kelamin")
add("Q5", 5, "Pendidikan Terakhir", "pilihan", "demografi",
    [("SD tidak tamat", 0), ("SD/sederajat", 0), ("SMA/sederajat", 0),
     ("Diploma (D1/D2/D3)", 0), ("Sarjana (D4/S1)", 0), ("Magister (S2)", 0),
     ("Doktor (S3)", 0)], kunci="pendidikan")
add("Q6", 6, "Pekerjaan", "pilihan", "demografi",
    [("Pelajar/mahasiswa", 0), ("ASN/TNI/Polri", 0), ("Pegawai swasta", 0),
     ("Wiraswasta/pedagang", 0), ("Petani/nelayan", 0), ("Buruh", 0),
     ("Ibu rumah tangga", 0), ("Tidak bekerja", 0), ("Lainnya", 0)], kunci="pekerjaan")
add("Q7", 7, "Provinsi Asal", "pilihan", "demografi",
    [("Jawa Barat", 0), ("DKI Jakarta", 0), ("Banten", 0), ("Jawa Tengah", 0),
     ("Jawa Timur", 0), ("Lainnya", 0)], kunci="provinsi")
add("Q8", 8, "Kabupaten/Kota Asal (Provinsi Jawa Barat)", "pilihan", "demografi",
    [("Kabupaten Cirebon", 0), ("Kota Cirebon", 0), ("Lainnya", 0)], kunci="kabkota")
# Tambahan portal: bukan bagian kuesioner resmi, dibutuhkan untuk peta & filter kecamatan.
add("Q8b", 8, "Kecamatan domisili (dipakai portal untuk peta literasi)", "wilayah",
    "demografi", [], kunci="kecamatan")
add("Q9", 9, "Apakah di wilayah Anda akses terhadap layanan publik, termasuk perpustakaan, "
             "mudah untuk dijangkau atau diakses?", "pilihan", "demografi",
    [("Sulit dijangkau", 0), ("Mudah dijangkau", 0)], kunci="akses_layanan_publik")
add("Q10", 10, "Berapakah jarak rumah Anda ke perpustakaan terdekat?", "pilihan", "demografi",
    [("Kurang dari 1 km", 0), ("2–3 km", 0), ("4–5 km", 0), ("Lebih dari 5 km", 0)],
    kunci="jarak_perpustakaan")

# ── indikator inti TKM
add("Q11", 11, "Dalam sehari, berapa lama rata-rata Anda membaca bahan bacaan (buku fiksi maupun "
               "nonfiksi) tercetak dan/atau digital (melalui handphone, laptop, tablet, dsb)?",
    "pilihan", "indikator_inti",
    [("Kurang dari 1 jam", 1), ("1 jam–1 jam 59 menit", 2),
     ("2 jam–2 jam 59 menit", 3), ("3 jam atau lebih", 4)])
add("Q12", 12, "Dalam seminggu, berapa kali rata-rata Anda membaca bahan bacaan (buku fiksi maupun "
               "nonfiksi) tercetak dan/atau digital (melalui handphone, laptop, tablet, dsb)?",
    "pilihan", "indikator_inti",
    [("1–2 kali", 1), ("3–4 kali", 2), ("5–6 kali", 3), (">6 kali", 4)])
add("Q13", 13, "Berapa jumlah bahan bacaan (buku fiksi maupun nonfiksi) tercetak dan/atau digital "
               "yang Anda baca rata-rata selama tiga bulan?", "pilihan", "indikator_inti",
    [("1–2 bahan", 1), ("3–4 bahan", 2), ("5–6 bahan", 3), ("Lebih dari 6 bahan", 4)])

# ── 14–45 PRA MEMBACA (32 item)
PRA = [
    (14, "Saya membaca buku karena saya merasa senang saat membaca.", "likert"),
    (15, "Saya membaca buku yang menarik minat saya tanpa paksaan orang lain.", "likert"),
    (16, "Saya membaca untuk mencapai tujuan tertentu (misal: menambah pengetahuan, "
         "mengerjakan tugas).", "likert"),
    (17, "Saya membaca untuk memahami informasi penting sebelum mengambil keputusan.", "likert"),
    (18, "Saya percaya bahwa saya dapat memahami teks walaupun topiknya baru bagi saya.", "likert"),
    (19, "Saya merasa percaya diri saat menceritakan kembali isi bacaan.", "likert"),
    (20, "Saya membaca karena didorong oleh orang lain.", "likert"),
    (21, "Saya membaca untuk memenuhi tugas atau kewajiban.", "likert"),
    (22, "Saya memiliki koleksi buku di rumah yang selalu tersedia untuk dibaca.", "likert"),
    (23, "Saya dapat mengunduh e-book dengan mudah dari internet kalau mau membaca.", "likert"),
    (24, "Dalam sebulan terakhir, saya membaca buku tercetak sebanyak … di luar kebutuhan "
         "tugas sekolah/kantor", "frekuensi"),
    (25, "Dalam sebulan terakhir, saya membaca buku digital sebanyak … di luar kebutuhan "
         "tugas sekolah/kantor", "frekuensi"),
    (26, "Saya biasanya membaca buku tercetak selama …", "frekuensi"),
    (27, "Saya biasanya membaca buku digital selama …", "frekuensi"),
    (28, "Saya memiliki pencahayaan yang cukup saat membaca.", "likert"),
    (29, "Saya mudah menemukan tempat yang nyaman untuk membaca.", "likert"),
    (30, "Saya sering melihat anggota keluarga membaca sehingga saya terinspirasi membaca.",
     "likert"),
    (31, "Saya dan keluarga sering membaca bersama.", "likert"),
    (32, "Tokoh publik (influencer, politisi, duta baca, tokoh masyarakat, dll.) "
         "merekomendasikan bacaan yang sesuai dengan minat saya.", "likert"),
    (33, "Tokoh publik (influencer, politisi, duta baca, tokoh masyarakat, dll.) memberikan "
         "dorongan dan arahan kepada saya agar saya membaca.", "likert"),
    (34, "Saya sering berdiskusi dengan teman tentang buku yang kami baca.", "likert"),
    (35, "Teman saya memberi saya rekomendasi buku yang menarik.", "likert"),
    (36, "Saya mengikuti kegiatan literasi (misal: klub buku, workshop membaca).", "likert"),
    (37, "Saya sering berpartisipasi dalam tantangan membaca (reading challenge).", "likert"),
    (38, "Orang di lingkungan saya menghargai kebiasaan membaca.", "likert"),
    (39, "Media lokal mempromosikan kegiatan membaca.", "likert"),
    (40, "Orang-orang di lingkungan saya sering membaca.", "likert"),
    (41, "Acara budaya di tempat saya sering melibatkan kegiatan membaca.", "likert"),
    (42, "Saya menjadi anggota/pengurus organisasi pembaca/literasi.", "likert"),
    (43, "Saya membantu penyelenggaraan acara literasi di lingkungan saya.", "likert"),
    (44, "Saya menggunakan perpustakaan digital untuk membaca materi budaya.", "likert"),
    (45, "Saya mengikuti tur atau acara budaya yang melibatkan kegiatan literasi.", "likert"),
]

# ── 46–61 SAAT MEMBACA (16 item)
SAAT = [
    (46, "Saya dapat mempertahankan fokus saat membaca hingga selesai."),
    (47, "Saya memilih tempat tenang untuk membaca."),
    (48, "Saya membuat catatan atau menandai bagian penting dalam teks."),
    (49, "Saya membuat ringkasan setelah selesai membaca."),
    (50, "Saya sering bertanya pada diri sendiri untuk memeriksa pemahaman."),
    (51, "Saya berdiskusi tentang teks yang saya baca dengan orang lain setelah membaca."),
    (52, "Saya dapat menilai diri sendiri tingkat pemahaman saya tentang isi bacaan yang "
         "saya baca."),
    (53, "Saya meminta bantuan orang lain jika menemukan bagian sulit."),
    (54, "Saya tertarik membaca opini/pendapat orang lain tentang isi sebuah buku."),
    (55, "Saya tertarik untuk bertukar pikiran terkait buku yang saya baca dengan orang lain."),
    (56, "Saya suka membaca bersama teman atau kelompok."),
    (57, "Saya merencanakan waktu membaca bersama."),
    (58, "Saya membahas arti kata sulit dalam teks bersama teman."),
    (59, "Saya mencatat dan mencari arti kata sulit dalam kamus/ensiklopedia."),
    (60, "Saya menggunakan bacaan untuk memecahkan masalah sehari-hari."),
    (61, "Saya menulis laporan berdasarkan hasil baca."),
]

# ── 62–71 PASCA MEMBACA (10 item). Q62 satu-satunya item reverse.
PASCA = [
    (62, "Setelah membaca, saya tidak merasa perlu mencari informasi tambahan melalui "
         "perpustakaan.", True),
    (63, "Pengetahuan yang saya peroleh dari membaca membuat saya lebih sering memanfaatkan "
         "koleksi perpustakaan.", False),
    (64, "Setelah membaca, saya tertarik berdiskusi mengenai bacaan dengan pustakawan atau "
         "pengguna perpustakaan lainnya.", False),
    (65, "Saya mengikuti kegiatan literasi atau diskusi yang diselenggarakan perpustakaan "
         "setelah membaca.", False),
    (66, "Bacaan yang saya selesaikan membuat saya termotivasi ingin kembali mengunjungi "
         "perpustakaan.", False),
    (67, "Setelah membaca, saya semakin bersemangat mencari bacaan baru di perpustakaan.", False),
    (68, "Saya yakin perpustakaan dapat membantu saya memperluas pengetahuan yang saya peroleh "
         "dari membaca.", False),
    (69, "Saya percaya diri menggunakan layanan perpustakaan untuk memperluas pengetahuan yang "
         "telah saya peroleh dari bacaan sebelumnya.", False),
    (70, "Setelah membaca, saya menganggap perpustakaan merupakan sumber belajar yang tepat "
         "untuk mengembangkan diri.", False),
    (71, "Setelah membaca, saya bersedia meluangkan waktu mengunjungi atau menggunakan layanan "
         "digital perpustakaan untuk memperoleh bacaan yang bermanfaat.", False),
]

SKALA = {"likert": LIKERT, "frekuensi": FREKUENSI}
for n, teks, jenis in PRA:
    add("Q%d" % n, n, teks, "likert", "dimensi", SKALA[jenis], dimensi="pra")
for n, teks in SAAT:
    add("Q%d" % n, n, teks, "likert", "dimensi", LIKERT, dimensi="saat")
for n, teks, rev in PASCA:
    add("Q%d" % n, n, teks, "likert", "dimensi", LIKERT, dimensi="pasca", rev=rev)

# 71 nomor resmi + Q8b (kecamatan, tambahan portal)
assert len(Q) == 72, len(Q)
assert [q["nomor"] for q in Q] == list(range(1, 9)) + [8] + list(range(9, 72))
assert len([q for q in Q if q["dimensi"] == "pra"]) == 32
assert len([q for q in Q if q["dimensi"] == "saat"]) == 16
assert len([q for q in Q if q["dimensi"] == "pasca"]) == 10
assert [q["kode"] for q in Q if q["rev"]] == ["Q62"]
assert not any("[ISI]" in q["teks"] for q in Q)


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
-- Jangan edit manual; ubah tabel PRA/SAAT/PASCA di generator lalu jalankan ulang.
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
  on conflict (instrumen_id, kode_soal) do update
    set teks = excluded.teks, nomor_tampil = excluded.nomor_tampil,
        tipe = excluded.tipe, peran = excluded.peran, kunci = excluded.kunci,
        dimensi = excluded.dimensi, is_reverse = excluded.is_reverse,
        skala_max = excluded.skala_max, wajib = excluded.wajib, urutan = excluded.urutan;

  insert into opsi_jawaban (pertanyaan_id, label, skor, urutan)
  select p.id, o.label, o.skor, o.urutan
    from (values
{opts}
    ) as o(kode, label, skor, urutan)
    join pertanyaan p on p.instrumen_id = v_inst and p.kode_soal = o.kode
  on conflict (pertanyaan_id, urutan) do update
    set label = excluded.label, skor = excluded.skor;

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
