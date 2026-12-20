import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { angka, KATEGORI_KELAS, type Ringkasan } from "@/lib/types";
import GrafikRespons from "@/components/GrafikRespons";
import Ikon from "@/components/Ikon";
import { aturPublikasi } from "./actions";

const STATUS_LABEL: Record<string, string> = {
  valid: "Valid",
  tidak_lengkap: "Tidak lengkap",
};

type ResponsRow = {
  wilayah_id: string | null;
  demografi: Record<string, string> | null;
  created_at: string;
};

function KartuMetrik({
  label,
  nilai,
  ikon,
  catatan,
  badge,
  href,
}: {
  label: string;
  nilai: string | number;
  ikon: string;
  catatan?: string;
  badge?: string;
  href?: string;
}) {
  const isi = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">{label}</p>
          <p className="mt-1 text-3xl font-extrabold tracking-tight tabular-nums text-ink">{nilai}</p>
        </div>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-tint text-brand">
          <Ikon nama={ikon} className="h-5 w-5" />
        </span>
      </div>
      {(badge || catatan) && (
        <div className="mt-4 flex items-center justify-between gap-2 text-[11px]">
          {badge ? (
            <span className="inline-flex items-center rounded-full bg-brand-tint px-2 py-0.5 font-semibold text-brand-dark">
              {badge}
            </span>
          ) : (
            <span />
          )}
          {catatan && <span className="truncate text-muted">{catatan}</span>}
        </div>
      )}
    </>
  );

  if (href) {
    return (
      <Link href={href} className="card flex flex-col justify-between transition-colors hover:border-brand/40">
        {isi}
      </Link>
    );
  }
  return <div className="card flex flex-col justify-between">{isi}</div>;
}

function formatWaktu(iso: string | null | undefined) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  });
}

export default async function AdminRingkasan({
  searchParams,
}: {
  searchParams: Promise<{ pesan?: string; galat?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();

  const [{ data: stat }, { data: ringkasRaw }, { count: pengajuanBaru }, { count: tbMenunggu }, { data: respons }, { data: kecamatan }, { data: publikasi }, { data: periodeRaw }] =
    await Promise.all([
      supabase.rpc("statistik_survei", { p_periode: null }),
      supabase.rpc("tkm_ringkasan"),
      supabase
        .from("pengajuan")
        .select("*", { count: "exact", head: true })
        .eq("status", "menunggu"),
      supabase
        .from("taman_baca")
        .select("*", { count: "exact", head: true })
        .eq("status_verifikasi", "menunggu"),
      supabase.from("respons_survei").select("wilayah_id, demografi, created_at").eq("status", "valid"),
      supabase.from("wilayah").select("id, nama").eq("tipe", "kecamatan").order("nama"),
      supabase
        .from("publikasi_tkm")
        .select("tampil_publik, diubah_pada")
        .eq("id", true)
        .maybeSingle(),
      supabase.from("periode_survei").select("nama, tahun").eq("status", "aktif").maybeSingle(),
    ]);

  const tampil = Boolean(publikasi?.tampil_publik);
  const r = (ringkasRaw?.[0] as Ringkasan) ?? null;
  const perStatus = (stat ?? []) as { status: string; jumlah: number }[];
  const total = perStatus.reduce((a, b) => a + Number(b.jumlah), 0);
  const tidakLengkap = Number(perStatus.find((s) => s.status === "tidak_lengkap")?.jumlah ?? 0);

  const rows = (respons ?? []) as ResponsRow[];
  const daftarKec = (kecamatan ?? []) as { id: string; nama: string }[];
  const wilayahTerisi = new Set(rows.map((row) => row.wilayah_id).filter(Boolean)).size;
  const terakhir = rows.reduce((max, row) => (row.created_at > max ? row.created_at : max), "");
  const periode = periodeRaw as { nama: string; tahun: number } | null;

  const dimensi = [
    { label: "1. Pra membaca", nilai: r?.nilai_pra },
    { label: "2. Saat membaca", nilai: r?.nilai_saat },
    { label: "3. Pascamembaca", nilai: r?.nilai_pasca },
  ];

  const tindak = [
    (pengajuanBaru ?? 0) > 0
      ? {
          id: "pengajuan",
          nama: "Pengajuan pengelola",
          jenis: "Perubahan data taman baca / kegiatan",
          jumlah: pengajuanBaru ?? 0,
          status: "Menunggu",
          kelas: "badge-warn",
          href: "/admin/pengajuan",
          aksi: "Periksa pengajuan",
        }
      : null,
    (tbMenunggu ?? 0) > 0
      ? {
          id: "taman-baca",
          nama: "Taman baca",
          jenis: "Data taman baca perlu verifikasi",
          jumlah: tbMenunggu ?? 0,
          status: "Menunggu",
          kelas: "badge-warn",
          href: "/admin/taman-baca",
          aksi: "Buka taman baca",
        }
      : null,
    tidakLengkap > 0
      ? {
          id: "tidak-lengkap",
          nama: "Respons tidak lengkap",
          jenis: "Data survei perlu diperiksa",
          jumlah: tidakLengkap,
          status: "Perlu cek",
          kelas: "badge-err",
          href: "/admin/respons?status=tidak_lengkap",
          aksi: "Lihat data",
        }
      : null,
  ].filter((x): x is NonNullable<typeof x> => x !== null);

  return (
    <div className="space-y-4">
      {sp.galat && <div className="banner banner-err">Gagal mengubah publikasi: {sp.galat}</div>}
      {sp.pesan && <div className="banner banner-info">Publikasi nilai TKM berhasil diperbarui.</div>}

      <section className="card">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold tracking-tight text-ink md:text-3xl">
                Dashboard TKM Internal
              </h1>
              <span className="badge badge-brand">Portal Literasi</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/respons"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-line bg-canvas px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-brand-tint hover:text-brand"
            >
              <Ikon nama="analytics" className="h-4 w-4 text-brand" />
              Data survei
            </Link>
            <Link href="/dashboard" className="btn-primary min-h-[38px] px-3.5 py-1.5 text-xs">
              <Ikon nama="dashboard" className="h-4 w-4" />
              Lihat dashboard publik
            </Link>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg bg-canvas px-3 py-2 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Ikon nama="clock" className="h-4 w-4 text-brand" />
            Periode aktif:{" "}
            <strong className="font-semibold text-ink">
              {periode ? `${periode.nama} (${periode.tahun})` : "Belum ada periode aktif"}
            </strong>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Ikon nama="activity" className="h-4 w-4 text-brand" />
            Terakhir respons:{" "}
            <strong className="font-semibold text-ink">{terakhir ? formatWaktu(terakhir) : "Belum ada respons"}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Ikon nama="map" className="h-4 w-4 text-brand" />
            Cakupan:{" "}
            <strong className="font-semibold text-ink">
              {wilayahTerisi} dari {daftarKec.length} kecamatan
            </strong>
          </span>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KartuMetrik
          label="Total respons valid"
          nilai={total}
          ikon="database"
          badge={wilayahTerisi > 0 ? `${wilayahTerisi} kecamatan` : "Belum ada data"}
          catatan="Masuk perhitungan TKM"
        />
        <KartuMetrik
          label="Pengajuan menunggu"
          nilai={pengajuanBaru ?? 0}
          ikon="inbox"
          href="/admin/pengajuan"
          catatan="Perlu ditinjau"
        />
        <KartuMetrik
          label="Taman baca menunggu"
          nilai={tbMenunggu ?? 0}
          ikon="book"
          href="/admin/taman-baca"
          catatan="Perlu verifikasi"
        />
        <KartuMetrik
          label="Publikasi nilai TKM"
          nilai={tampil ? "Tampil" : "Belum"}
          ikon="lock"
          href="#publikasi"
          badge={tampil ? "Di halaman publik" : "Belum tampil"}
          catatan="Publikasi ke publik"
        />
      </div>

      <GrafikRespons rows={rows} kecamatan={daftarKec} />

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Ikon nama="shield" className="h-[18px] w-[18px] text-brand" />
              Nilai TKM internal
            </h2>
            <span className="badge badge-warn">Hasil survei</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            Angka agregat dari respons berstatus valid yang dihitung otomatis oleh sistem.
          </p>

          <div className="mt-4 rounded-xl bg-canvas p-4">
            <p className="label">Nilai indeks TKM</p>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex items-baseline gap-2">
                <span className="text-5xl font-extrabold tracking-tight tabular-nums text-brand">
                  {r ? angka(r.tkm) : "—"}
                </span>
                <span className="text-sm font-semibold text-muted">/ 100</span>
              </div>
              {r?.kategori && (
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ring-1 ${
                    KATEGORI_KELAS[r.kategori] ?? "bg-slate-800 text-muted ring-line"
                  }`}
                >
                  {r.kategori}
                </span>
              )}
            </div>
            {r?.label && <p className="mt-2 text-xs font-semibold text-warn">{r.label}</p>}
          </div>

          <div className="mt-4 space-y-3">
            <p className="label">Rincian 3 dimensi</p>
            {dimensi.map((item) => (
              <div key={item.label}>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted">{item.label}</span>
                  <span className="font-bold tabular-nums text-brand">{angka(item.nilai)}</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-brand-tint">
                  <div
                    className="h-full rounded-full bg-brand"
                    style={{
                      width: `${Math.max(0, Math.min(100, Number(item.nilai ?? 0)))}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-3 text-xs">
            <div>
              <dt className="text-muted">Indeks Pembangunan Manusia</dt>
              <dd className="mt-0.5 font-semibold tabular-nums text-ink">{angka(r?.ipm)}</dd>
            </div>
            <div>
              <dt className="text-muted">Responden valid</dt>
              <dd className="mt-0.5 font-semibold tabular-nums text-ink">{r?.n ?? 0}</dd>
            </div>
          </dl>
        </div>

        <div id="publikasi" className="card flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Ikon nama="lock" className="h-[18px] w-[18px] text-brand" />
              Publikasi nilai TKM
            </h2>
            <span className={`badge ${tampil ? "badge-ok" : "badge-warn"}`}>
              {tampil ? "Tampil ke publik" : "Belum ditampilkan"}
            </span>
          </div>

          <div
            className={`mt-4 rounded-xl border p-4 ${
              tampil ? "border-brand/20 bg-brand-tint" : "border-line bg-accent-tint/70"
            }`}
          >
            <div className="flex items-start gap-3">
              <span
                className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${
                  tampil ? "bg-brand text-white" : "bg-accent text-ink"
                }`}
              >
                <Ikon nama={tampil ? "check" : "lock"} className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-ink">
                  {tampil
                    ? "Nilai TKM sedang ditampilkan di halaman publik."
                    : "Nilai TKM belum ditampilkan ke publik."}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  {tampil
                    ? "Dashboard TKM publik, beranda, dan peta menampilkan nilai agregat hasil survei."
                    : "Dashboard publik, beranda, dan peta belum menampilkan nilai sampai Anda menyetujui publikasi."}
                </p>
              </div>
            </div>
          </div>

          <dl className="mt-4 divide-y divide-line text-xs">
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-muted">Status</dt>
              <dd className="font-semibold text-ink">{tampil ? "Dipublikasikan" : "Menunggu persetujuan"}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="text-muted">Terakhir diubah</dt>
              <dd className="text-right font-semibold text-ink">{formatWaktu(publikasi?.diubah_pada)}</dd>
            </div>
          </dl>

          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
            <Link href="/dashboard" className="text-xs font-semibold text-brand hover:underline">
              Lihat dashboard publik →
            </Link>
            <form action={aturPublikasi}>
              <input type="hidden" name="tampil" value={tampil ? "0" : "1"} />
              <button className={tampil ? "btn-danger text-xs" : "btn-primary text-xs"}>
                {tampil ? "Tarik dari publik" : "Setujui & tampilkan ke publik"}
              </button>
            </form>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Ikon nama="alert" className="h-[18px] w-[18px] text-accent-dark" />
            <h2 className="text-sm font-semibold text-ink">Data yang perlu ditindaklanjuti</h2>
          </div>
          <Link href="/admin/pengajuan" className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
            Buka pengajuan
            <Ikon nama="arrow" className="h-4 w-4" />
          </Link>
        </div>

        {tindak.length === 0 ? (
          <p className="mt-4 text-sm text-muted">Tidak ada antrean tindak lanjut.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-canvas text-[10px] font-bold uppercase tracking-[0.1em] text-muted">
                  <th className="rounded-l-lg px-3 py-2.5">Kebutuhan</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Jumlah</th>
                  <th className="rounded-r-lg px-3 py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {tindak.map((item) => (
                  <tr key={item.id} className="transition-colors hover:bg-canvas">
                    <td className="px-3 py-3">
                      <p className="font-bold text-brand">{item.nama}</p>
                      <p className="mt-0.5 text-muted">{item.jenis}</p>
                    </td>
                    <td className="px-3 py-3">
                      <span className={`badge ${item.kelas}`}>{item.status}</span>
                    </td>
                    <td className="px-3 py-3 font-bold tabular-nums text-ink">{item.jumlah}</td>
                    <td className="px-3 py-3 text-right">
                      <Link
                        href={item.href}
                        className="inline-flex items-center gap-1 rounded-md bg-brand-tint px-3 py-1.5 text-xs font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
                      >
                        {item.aksi}
                        <Ikon nama="arrow" className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
