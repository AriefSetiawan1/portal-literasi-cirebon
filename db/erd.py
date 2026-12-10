# -*- coding: utf-8 -*-
"""Generator ERD Portal Literasi Kab. Cirebon.

Sumber tunggal: dict ENT (tabel + kolom) dan REL (relasi).
Output: docs/erd.html  (SVG inline, tanpa dependensi eksternal)

Self-check: setiap segmen garis diuji terhadap semua kotak tabel.
Kalau ada garis menembus tabel lain, script mencetak pelanggaran.
"""
import os

W_BOX, HEADER, ROW, PAD_B = 272, 34, 17, 12
GAP_X, GAP_Y, TOP, X0 = 60, 56, 90, 40

DOM = {
    "instr":   ("rgba(76,29,149,0.45)",  "#a78bfa"),  # instrumen survei
    "resp":    ("rgba(6,78,59,0.45)",    "#34d399"),  # respons + skor
    "auth":    ("rgba(8,51,68,0.55)",    "#22d3ee"),  # akun + akses
    "master":  ("rgba(30,41,59,0.70)",   "#94a3b8"),  # wilayah
    "content": ("rgba(120,53,15,0.35)",  "#fbbf24"),  # taman baca + berita acara
    "flow":    ("rgba(136,19,55,0.40)",  "#fb7185"),  # pengajuan + notifikasi
}

ENT = {
    "periode_survei": ("instr", [
        ("id", "uuid PK"), ("nama", "text"), ("tahun", "int"),
        ("tanggal_mulai", "date"), ("tanggal_selesai", "date"),
        ("status", "text"),  # draft | aktif | tutup
    ]),
    "instrumen": ("instr", [
        ("id", "uuid PK"), ("periode_id", "uuid FK"), ("nama", "text"),
        ("versi", "int"), ("aktif", "bool"),
    ]),
    "pertanyaan": ("instr", [
        ("id", "uuid PK"), ("instrumen_id", "uuid FK"),
        ("kode_soal", "text"),      # Q1..Q71, stabil
        ("nomor_tampil", "int"),    # bisa dobel (dua soal no.9)
        ("teks", "text"), ("tipe", "text"), ("peran", "text"),
        ("dimensi", "text"),        # pra | saat | pasca | null
        ("is_reverse", "bool"), ("skala_max", "int"),
        ("wajib", "bool"), ("urutan", "int"),
    ]),
    "opsi_jawaban": ("instr", [
        ("id", "uuid PK"), ("pertanyaan_id", "uuid FK"),
        ("label", "text"), ("skor", "int"), ("urutan", "int"),
    ]),
    "rule_version": ("instr", [
        ("id", "uuid PK"), ("instrumen_id", "uuid FK"), ("versi", "int"),
        ("bobot", "jsonb"), ("interval_kategori", "jsonb"),
        ("snapshot", "jsonb"), ("created_at", "timestamptz"),
    ]),

    "respons_survei": ("resp", [
        ("id", "uuid PK"), ("periode_id", "uuid FK"),
        ("instrumen_id", "uuid FK"), ("rule_version_id", "uuid FK"),
        ("wilayah_id", "uuid FK"),   # kecamatan asal (metadata filter)
        ("demografi", "jsonb"),      # usia, JK, pendidikan, pekerjaan
        ("lolos_penyaring", "bool"), ("status", "text"),
        ("created_at", "timestamptz"),
    ]),
    "jawaban_respons": ("resp", [
        ("id", "bigint PK"), ("respons_id", "uuid FK"),
        ("pertanyaan_id", "uuid FK"), ("opsi_id", "uuid FK"),
        ("skor_mentah", "int"), ("skor_final", "int"),  # final = setelah reverse
    ]),
    "hasil_skor": ("resp", [
        ("id", "uuid PK"), ("respons_id", "uuid FK UNIQUE"),
        ("rule_version_id", "uuid FK"),
        ("tkm_individu", "numeric(5,2)"), ("nilai_pra", "numeric(5,2)"),
        ("nilai_saat", "numeric(5,2)"), ("nilai_pasca", "numeric(5,2)"),
        ("ipm", "numeric(5,2)"), ("kategori", "text"),
    ]),

    "profiles": ("auth", [
        ("id", "uuid PK"), ("nama", "text"),
        ("role", "text"),        # admin | pengelola
        ("is_active", "bool"), ("created_at", "timestamptz"),
    ]),
    "pengelola_taman_baca": ("auth", [
        ("user_id", "uuid PK FK"), ("taman_baca_id", "uuid PK FK"),
        ("created_at", "timestamptz"),
    ]),
    "wilayah": ("master", [
        ("id", "uuid PK"), ("tipe", "text"),  # kabupaten_kota | kecamatan
        ("nama", "text"), ("parent_id", "uuid FK"),
    ]),

    "taman_baca": ("content", [
        ("id", "uuid PK"), ("nama", "text"), ("alamat", "text"),
        ("kecamatan_id", "uuid FK"), ("lat", "numeric(9,6)"),
        ("lng", "numeric(9,6)"), ("deskripsi", "text"),
        ("status_verifikasi", "text"), ("aktif", "bool"),
    ]),
    "kegiatan_literasi": ("content", [
        ("id", "uuid PK"), ("taman_baca_id", "uuid FK"), ("nama", "text"),
        ("mulai", "timestamptz"), ("selesai", "timestamptz"),
        ("deskripsi", "text"), ("status_verifikasi", "text"),
    ]),
    "pengajuan": ("flow", [
        ("id", "uuid PK"), ("pengelola_id", "uuid FK"),
        ("tipe", "text"),        # taman_baca | kegiatan
        ("target_id", "uuid"),   # polimorfik, tanpa FK
        ("payload", "jsonb"), ("status", "text"),
        ("catatan_admin", "text"), ("reviewed_by", "uuid FK"),
        ("reviewed_at", "timestamptz"),
    ]),

    "berita_acara": ("content", [
        ("id", "uuid PK"),
        ("taman_baca_id", "uuid FK"),  # nullable: lokasi teks bebas
        ("judul", "text"), ("tanggal_kegiatan", "date"),
        ("lokasi_teks", "text"), ("peserta", "text"), ("uraian", "text"),
        ("status", "text"),            # draft | terpublikasi
        ("penulis_id", "uuid FK"), ("published_at", "timestamptz"),
    ]),
    "lampiran_berita_acara": ("content", [
        ("id", "uuid PK"), ("berita_acara_id", "uuid FK"),
        ("path_storage", "text"), ("nama_file", "text"),
        ("mime", "text"), ("ukuran_byte", "int"),
    ]),
    "notifikasi": ("flow", [
        ("id", "uuid PK"), ("user_id", "uuid FK"), ("tipe", "text"),
        ("ref_id", "uuid"), ("pesan", "text"), ("dibaca", "bool"),
        ("created_at", "timestamptz"),
    ]),
}

# urutan kolom kiri -> kanan; hub (profiles, wilayah) sengaja di tengah
COLS = [
    ["periode_survei", "instrumen", "pertanyaan", "opsi_jawaban", "rule_version"],
    ["respons_survei", "jawaban_respons", "hasil_skor"],
    ["profiles", "pengelola_taman_baca", "wilayah"],
    ["taman_baca", "kegiatan_literasi", "pengajuan"],
    ["berita_acara", "lampiran_berita_acara", "notifikasi"],
]

# (parent, parent_field, child, child_field, route)
REL = [
    ("periode_survei", "id", "instrumen", "periode_id", "v"),
    ("instrumen", "id", "pertanyaan", "instrumen_id", "v"),
    ("pertanyaan", "id", "opsi_jawaban", "pertanyaan_id", "v"),
    ("instrumen", "id", "rule_version", "instrumen_id", "side"),

    ("periode_survei", "id", "respons_survei", "periode_id", "adj"),
    ("instrumen", "id", "respons_survei", "instrumen_id", "adj"),
    ("pertanyaan", "id", "jawaban_respons", "pertanyaan_id", "adj"),
    ("opsi_jawaban", "id", "jawaban_respons", "opsi_id", "adj"),
    ("respons_survei", "id", "jawaban_respons", "respons_id", "v"),
    ("respons_survei", "id", "hasil_skor", "respons_id", "side"),
    ("rule_version", "id", "hasil_skor", "rule_version_id", "adj"),

    ("profiles", "id", "pengelola_taman_baca", "user_id", "v"),
    ("profiles", "id", "pengajuan", "pengelola_id", "adj"),
    ("profiles", "id", "pengajuan", "reviewed_by", "adj"),
    ("profiles", "id", "berita_acara", "penulis_id", "far"),
    ("profiles", "id", "notifikasi", "user_id", "far"),

    ("wilayah", "id", "wilayah", "parent_id", "self"),
    ("wilayah", "id", "taman_baca", "kecamatan_id", "adj"),
    ("wilayah", "id", "respons_survei", "wilayah_id", "adj"),
    ("taman_baca", "id", "pengelola_taman_baca", "taman_baca_id", "adj"),

    ("taman_baca", "id", "kegiatan_literasi", "taman_baca_id", "v"),
    ("taman_baca", "id", "berita_acara", "taman_baca_id", "adj"),
    ("taman_baca", "id", "pengajuan", "target_id", "side_dash"),
    ("berita_acara", "id", "lampiran_berita_acara", "berita_acara_id", "v"),
]

# ---------------------------------------------------------------- layout
COLX, COLI = {}, {}
for ci, col in enumerate(COLS):
    x = X0 + ci * (W_BOX + GAP_X)
    y = TOP
    for name in col:
        COLX[name] = x
        COLI[name] = ci
        ENT[name] = (ENT[name][0], ENT[name][1], {"x": x, "y": y,
                      "h": HEADER + len(ENT[name][1]) * ROW + PAD_B})
        y += ENT[name][2]["h"] + GAP_Y

MAX_BOTTOM = max(e[2]["y"] + e[2]["h"] for e in ENT.values())
NCOL = len(COLS)
WIDTH = X0 * 2 + NCOL * W_BOX + (NCOL - 1) * GAP_X
HEIGHT = MAX_BOTTOM + 190


def meta(t):
    return ENT[t][2]


def frow(t, f):
    for i, (n, _) in enumerate(ENT[t][1]):
        if n == f:
            return i
    raise KeyError("%s.%s" % (t, f))


def pt(t, f, side):
    e = meta(t)
    y = e["y"] + HEADER + frow(t, f) * ROW + ROW / 2
    return {"l": (e["x"], y), "r": (e["x"] + W_BOX, y),
            "t": (e["x"] + W_BOX / 2, e["y"]),
            "b": (e["x"] + W_BOX / 2, e["y"] + e["h"])}[side]


LANE = {}
FAR_I = [0]


def lane(key, step=5):
    n = LANE.get(key, 0)
    LANE[key] = n + 1
    return n * step


def route(kind, p, pf, c, cf):
    """Kembalikan (points, end_dir). end_dir = arah datang ke titik akhir."""
    ci, cj = COLI[p], COLI[c]
    if kind == "v":
        x = meta(p)["x"] + W_BOX / 2
        pts = [(x, meta(p)["y"] + meta(p)["h"]), (x, meta(c)["y"])]
        return pts, (0, 1)

    if kind == "self":
        e = meta(p)
        y1 = e["y"] + HEADER + frow(p, pf) * ROW + ROW / 2
        y2 = e["y"] + HEADER + frow(c, cf) * ROW + ROW / 2
        lx = e["x"] - 22
        return [(e["x"], y1), (lx, y1), (lx, y2), (e["x"], y2)], (1, 0)

    if kind in ("adj", "side", "side_dash"):
        if kind == "adj" and ci != cj:
            if ci < cj:
                x1, y1 = pt(p, pf, "r")
                x2, y2 = pt(c, cf, "l")
                gx = meta(p)["x"] + W_BOX + GAP_X / 2 + 6 + lane(("adj", min(ci, cj)))
                d = (1, 0)
            else:
                x1, y1 = pt(p, pf, "l")
                x2, y2 = pt(c, cf, "r")
                gx = meta(p)["x"] - GAP_X / 2 - 6 - lane(("adj", min(ci, cj)))
                d = (-1, 0)
            return [(x1, y1), (gx, y1), (gx, y2), (x2, y2)], d

        # same column (atau dipaksa): keluar lewat sisi kanan, masuk sisi kanan
        x1, y1 = pt(p, pf, "r")
        x2, y2 = pt(c, cf, "r")
        gx = meta(p)["x"] + W_BOX + GAP_X / 2 - 6 - lane(("side", ci))
        return [(x1, y1), (gx, y1), (gx, y2), (x2, y2)], (-1, 0)

    if kind == "far":
        i = FAR_I[0]
        FAR_I[0] += 1
        ly = 60 - i * 16
        tx = meta(c)["x"] - 24 - i * 6
        x1, y1 = pt(p, pf, "t")
        x2, y2 = pt(c, cf, "l")
        return [(x1, y1), (x1, ly), (tx, ly), (tx, y2), (x2, y2)], (1, 0)

    raise ValueError(kind)


def seg_hits(a, b, rect):
    """Segmen ortogonal vs kotak (x0,y0,x1,y1). True = menembus."""
    (x1, y1), (x2, y2) = a, b
    rx0, ry0 = rect[0], rect[1]
    rx1, ry1 = rect[0] + W_BOX, rect[1] + ENT_BY_RECT[rect][0]
    if y1 == y2:
        if not (ry0 < y1 < ry1):
            return False
        lo, hi = min(x1, x2), max(x1, x2)
        return lo < rx1 and hi > rx0
    if x1 == x2:
        if not (rx0 < x1 < rx1):
            return False
        lo, hi = min(y1, y2), max(y1, y2)
        return lo < ry1 and hi > ry0
    return False


ENT_BY_RECT = {}


def build():
    for t in ENT:
        e = meta(t)
        ENT_BY_RECT[(e["x"], e["y"])] = (e["h"], t)

    links, violations = [], []
    for p, pf, c, cf, kind in REL:
        pts, d = route(kind, p, pf, c, cf)
        dash = ' stroke-dasharray="4 4"' if kind in ("side_dash", "far") else ""
        col = DOM[ENT[c][0]][1]
        dd = "M" + " L".join("%.1f,%.1f" % q for q in pts)
        links.append('<path d="%s" fill="none" stroke="%s" stroke-opacity="0.55" '
                     'stroke-width="1.2" stroke-linejoin="round"%s/>' % (dd, col, dash))
        # crow's foot (sisi many) + tick (sisi one)
        ex, ey = pts[-1]
        bx, by = ex - d[0] * 10, ey - d[1] * 10
        px, py = -d[1], d[0]
        for qx, qy in ((ex, ey), (ex - d[0] * 3 + px * 7, ey - d[1] * 3 + py * 7),
                       (ex - d[0] * 3 - px * 7, ey - d[1] * 3 - py * 7)):
            links.append('<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="%s" '
                         'stroke-opacity="0.75" stroke-width="1.1"/>' % (bx, by, qx, qy, col))
        sx, sy = pts[0]
        links.append('<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="%s" '
                     'stroke-opacity="0.75" stroke-width="1.1"/>'
                     % (sx - px * 5, sy - py * 5, sx + px * 5, sy + py * 5, col))
        for a, b in zip(pts, pts[1:]):
            for rect, (h, t) in ENT_BY_RECT.items():
                if t in (p, c):
                    continue
                if seg_hits(a, b, rect):
                    violations.append("%s->%s menembus %s" % (p, c, t))

    boxes = []
    for t, (dom, fields, e) in ENT.items():
        fill, stroke = DOM[dom]
        x, y, h = e["x"], e["y"], e["h"]
        boxes.append('<rect x="%d" y="%d" width="%d" height="%d" rx="6" fill="#0b1220"/>'
                     % (x, y, W_BOX, h))
        boxes.append('<rect x="%d" y="%d" width="%d" height="%d" rx="6" fill="%s" '
                     'stroke="%s" stroke-width="1.4"/>' % (x, y, W_BOX, h, fill, stroke))
        boxes.append('<path d="M%d,%d v%d" stroke="%s" stroke-width="1.4" stroke-opacity="0.9"/>'
                     % (x, y + HEADER, HEADER, stroke))
        boxes.append('<text x="%d" y="%d" fill="#f1f5f9" font-size="11.5" '
                     'font-weight="600">%s</text>' % (x + 10, y + 22, t))
        for i, (n, ty) in enumerate(fields):
            fy = y + HEADER + i * ROW + 12
            ispk = "PK" in ty
            boxes.append('<text x="%d" y="%.1f" fill="%s" font-size="10.5">%s</text>'
                         % (x + 10, fy, "#e2e8f0" if ispk else "#cbd5e1", n))
            boxes.append('<text x="%d" y="%.1f" fill="%s" font-size="7.5" '
                         'text-anchor="end" font-family="inherit">%s</text>'
                         % (x + W_BOX - 10, fy, "#64748b" if not ispk else stroke, ty))

    # legend
    ly = MAX_BOTTOM + 46
    leg = ['<text x="%d" y="%d" fill="#94a3b8" font-size="10" '
           'letter-spacing="1.2">KETERANGAN</text>' % (X0, ly)]
    items = [("instr", "instrumen survei"), ("resp", "respons & skor"),
             ("auth", "akun & akses"), ("master", "wilayah"),
             ("content", "taman baca & berita acara"), ("flow", "alur pengajuan")]
    for i, (k, label) in enumerate(items):
        bx = X0 + i * 250
        leg.append('<rect x="%d" y="%d" width="10" height="10" rx="2" fill="%s" '
                   'stroke="%s"/>' % (bx, ly + 14, DOM[k][0], DOM[k][1]))
        leg.append('<text x="%d" y="%d" fill="#94a3b8" font-size="9.5">%s</text>'
                   % (bx + 18, ly + 23, label))
    ly2 = ly + 46
    leg.append('<path d="M%d,%d h34" stroke="#a78bfa" stroke-opacity="0.7" stroke-width="1.2"/>'
               % (X0, ly2))
    leg.append('<line x1="%d" y1="%d" x2="%d" y2="%d" stroke="#a78bfa" stroke-opacity="0.8"/>'
               % (X0 + 34, ly2, X0 + 26, ly2 - 7))
    leg.append('<line x1="%d" y1="%d" x2="%d" y2="%d" stroke="#a78bfa" stroke-opacity="0.8"/>'
               % (X0 + 34, ly2, X0 + 26, ly2 + 7))
    leg.append('<text x="%d" y="%d" fill="#94a3b8" font-size="9.5">'
               'kaki gagak = sisi many (FK), garis = 1 : N</text>' % (X0 + 44, ly2 + 4))
    leg.append('<path d="M%d,%d h34" stroke="#fbbf24" stroke-opacity="0.7" '
               'stroke-width="1.2" stroke-dasharray="4 4"/>' % (X0 + 330, ly2))
    leg.append('<text x="%d" y="%d" fill="#94a3b8" font-size="9.5">'
               'putus-putus = referensi polimorfik / lintas kolom</text>'
               % (X0 + 374, ly2 + 4))

    svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" '
           'width="%d" height="%d" font-family="\'JetBrains Mono\',ui-monospace,monospace">'
           '<defs><pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse">'
           '<path d="M40 0 L0 0 0 40" fill="none" stroke="#1e293b" stroke-width="0.5"/>'
           '</pattern></defs>'
           '<rect width="100%%" height="100%%" fill="#020617"/>'
           '<rect width="100%%" height="100%%" fill="url(#g)"/>'
           '<g>%s</g><g>%s</g><g>%s</g></svg>'
           % (WIDTH, HEIGHT, WIDTH, HEIGHT, "".join(links), "".join(boxes), "".join(leg)))
    return svg, violations


if __name__ == "__main__":
    svg, viol = build()
    here = os.path.dirname(os.path.abspath(__file__))
    out = os.path.join(os.path.dirname(here), "docs")
    os.makedirs(out, exist_ok=True)
    tpl = open(os.path.join(here, "erd_tpl.html"), encoding="utf-8").read()
    open(os.path.join(out, "erd.html"), "w", encoding="utf-8").write(
        tpl.replace("<!--SVG-->", svg))
    print("tabel:", len(ENT), "| relasi:", len(REL), "| kanvas: %dx%d" % (WIDTH, HEIGHT))
    print("pelanggaran garis:", len(viol))
    for v in viol:
        print("  !", v)
