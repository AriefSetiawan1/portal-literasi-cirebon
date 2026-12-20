import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { profilSaya } from "@/lib/auth";
import Ikon from "@/components/Ikon";

const STATUS_TB: Record<string, { label: string; kelas: string }> = {
  terverifikasi: { label: "Terverifikasi", kelas: "badge-ok" },
  menunggu: { label: "Menunggu", kelas: "badge-warn" },
  ditolak: { label: "Ditolak", kelas: "badge-err" },
};

const STATUS_PENGAJUAN: Record<string, { label: string; kelas: string }> = {
  menunggu: { label: "Menunggu", kelas: "badge-warn" },
  disetujui: { label: "Disetujui", kelas: "badge-ok" },
  perlu_revisi: { label: "Perlu revisi", kelas: "badge-err" },
  ditolak: { label: "Ditolak", kelas: "badge-err" },
};

type TamanBaca = { id: string; nama: string; alamat: string | null; status_verifikasi: string };
type Pengajuan = { id: string; tipe: string; status: string; created_at: string };

function KartuMetrik({
  label,
  nilai,
  ikon,
  catatan,
  href,
}: {
  label: string;
  nilai: string | number;
  ikon: string;
  catatan?: string;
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
      {catatan && <p className="mt-4 truncate text-[11px] text-muted">{catatan}</p>}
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

function formatTanggal(iso: string | null | undefined) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  });
}

export default async function KelolaRingkasan() {
  const sesi = await profilSaya();
  const supabase = await createClient();
  const userId = sesi?.userId ?? "";

  const [{ data: tautanRaw }, { data: notifRaw }, { count: notifBelum }, { data: pengajuanRaw }, { count: menunggu }] =
    await Promise.all([
      supabase
        .from("pengelola_taman_baca")
        .select("taman_baca(id, nama, alamat, status_verifikasi)")
        .eq("user_id", userId),
      supabase
        .from("notifikasi")
        .select("id, pesan, dibaca, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(8),
      supabase
        .from("notifikasi")
        .select("*", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("dibaca", false),
      supabase
        .from("pengajuan")
        .select("id, tipe, status, created_at")
        .eq("pengelola_id", userId)
        .order("created_at", { ascending: false })
        .limit(5),
      supabase
        .from("pengajuan")
        .select("*", { count: "exact", head: true })
        .eq("pengelola_id", userId)
        .eq("status", "menunggu"),
    ]);

  const tb = ((tautanRaw ?? []) as unknown as { taman_baca: TamanBaca | null }[])
    .map((t) => t.taman_baca)
    .filter((t): t is TamanBaca => !!t);
  const tbTerverifikasi = tb.filter((t) => t.status_verifikasi === "terverifikasi").length;
  const notif = (notifRaw ?? []) as { id: string; pesan: string; dibaca: boolean; created_at: string }[];
  const pengajuan = (pengajuanRaw ?? []) as Pengajuan[];

  return (
    <div className="space-y-4">
      <section className="card">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold tracking-tight text-ink md:text-3xl">
                Dashboard Pengelola
              </h1>
              <span className="badge badge-brand">Pengelola TBM</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/kelola/kegiatan"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-line bg-canvas px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-brand-tint hover:text-brand"
            >
              <Ikon nama="calendar" className="h-4 w-4 text-brand" />
              Kegiatan literasi
            </Link>
            <Link href="/kelola/pengajuan" className="btn-primary min-h-[38px] px-3.5 py-1.5 text-xs">
              <Ikon nama="clipboard" className="h-4 w-4" />
              Ajukan data
            </Link>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg bg-canvas px-3 py-2 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Ikon nama="book" className="h-4 w-4 text-brand" />
            Taman baca terkelola:{" "}
            <strong className="font-semibold text-ink">{tb.length}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Ikon nama="check" className="h-4 w-4 text-brand" />
            Terverifikasi:{" "}
            <strong className="font-semibold text-ink">{tbTerverifikasi}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Ikon nama="inbox" className="h-4 w-4 text-brand" />
            Pengajuan menunggu:{" "}
            <strong className="font-semibold text-ink">{menunggu ?? 0}</strong>
          </span>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KartuMetrik
          label="Taman baca Anda"
          nilai={tb.length}
          ikon="book"
          catatan="Terhubung ke akun ini"
        />
        <KartuMetrik
          label="Terverifikasi"
          nilai={tbTerverifikasi}
          ikon="check"
          catatan="Tampil di peta publik"
        />
        <KartuMetrik
          label="Pengajuan menunggu"
          nilai={menunggu ?? 0}
          ikon="inbox"
          href="/kelola/pengajuan"
          catatan="Menunggu verifikasi admin"
        />
        <KartuMetrik
          label="Notifikasi belum dibaca"
          nilai={notifBelum ?? 0}
          ikon="bell"
          catatan="Pembaruan pengajuan"
        />
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-12">
        <div className="card lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Ikon nama="book" className="h-[18px] w-[18px] text-brand" />
              Taman baca yang Anda kelola
            </h2>
            <span className="badge badge-neutral">{tb.length} taman baca</span>
          </div>

          {tb.length === 0 ? (
            <div className="mt-4 rounded-xl bg-canvas p-4 text-sm text-muted">
              Belum terhubung ke taman baca. Hubungi admin Dispusip.
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {tb.map((t) => {
                const status = STATUS_TB[t.status_verifikasi] ?? {
                  label: t.status_verifikasi,
                  kelas: "badge-neutral",
                };
                return (
                  <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{t.nama}</p>
                      <p className="mt-0.5 truncate text-xs text-muted">{t.alamat ?? "Alamat belum diisi"}</p>
                    </div>
                    <span className={`badge ${status.kelas}`}>{status.label}</span>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
            <p className="text-xs text-muted">Ajukan penambahan atau perubahan data melalui menu pengajuan.</p>
            <Link href="/kelola/pengajuan" className="btn-ghost min-h-[38px] px-3.5 py-1.5 text-xs">
              Ajukan data
            </Link>
          </div>
        </div>

        <div className="card lg:col-span-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Ikon nama="bell" className="h-[18px] w-[18px] text-brand" />
              Notifikasi
            </h2>
            {(notifBelum ?? 0) > 0 && <span className="badge badge-warn">{notifBelum} belum dibaca</span>}
          </div>

          {notif.length === 0 ? (
            <p className="mt-4 text-sm text-muted">Belum ada notifikasi.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {notif.map((n) => (
                <li key={n.id} className="flex items-start gap-2.5 py-3">
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.dibaca ? "bg-line" : "bg-accent"}`}
                  />
                  <div className="min-w-0">
                    <p className={`text-xs leading-relaxed ${n.dibaca ? "text-muted" : "font-semibold text-ink"}`}>
                      {n.pesan}
                    </p>
                    <p className="mt-1 text-[10px] text-muted">
                      {new Date(n.created_at).toLocaleString("id-ID", {
                        dateStyle: "medium",
                        timeStyle: "short",
                        timeZone: "Asia/Jakarta",
                      })}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Ikon nama="clipboard" className="h-[18px] w-[18px] text-brand" />
            Pengajuan terbaru
          </h2>
          <Link href="/kelola/pengajuan" className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
            Buka pengajuan
            <Ikon nama="arrow" className="h-4 w-4" />
          </Link>
        </div>

        {pengajuan.length === 0 ? (
          <p className="mt-4 text-sm text-muted">Belum ada pengajuan.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-canvas text-[10px] font-bold uppercase tracking-[0.1em] text-muted">
                  <th className="rounded-l-lg px-3 py-2.5">Tipe pengajuan</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Tanggal</th>
                  <th className="rounded-r-lg px-3 py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {pengajuan.map((p) => {
                  const status = STATUS_PENGAJUAN[p.status] ?? { label: p.status, kelas: "badge-neutral" };
                  return (
                    <tr key={p.id} className="transition-colors hover:bg-canvas">
                      <td className="px-3 py-3 font-semibold text-ink">
                        {p.tipe === "taman_baca" ? "Taman baca" : "Kegiatan literasi"}
                      </td>
                      <td className="px-3 py-3">
                        <span className={`badge ${status.kelas}`}>{status.label}</span>
                      </td>
                      <td className="px-3 py-3 text-muted">{formatTanggal(p.created_at)}</td>
                      <td className="px-3 py-3 text-right">
                        <Link
                          href="/kelola/pengajuan"
                          className="inline-flex items-center gap-1 rounded-md bg-brand-tint px-3 py-1.5 text-xs font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
                        >
                          Lihat
                          <Ikon nama="arrow" className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
