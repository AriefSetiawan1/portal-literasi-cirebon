type Baris = { wilayah_id: string | null; demografi: Record<string, string> | null };
type Kec = { id: string; nama: string };

const USIA = ["15–17", "18–24", "25–34", "35–44", "45–54", "55–64", "≥65"];
const penuh = (u: string) => (u === "≥65" ? "≥65 tahun" : `${u} tahun`);

function hitung(rows: Baris[], kunci: string) {
  const m = new Map<string, number>();
  for (const r of rows) {
    const v = r.demografi?.[kunci]?.trim() || "Belum diisi";
    m.set(v, (m.get(v) ?? 0) + 1);
  }
  return m;
}

function BarisGrafik({ label, nilai, maks, warna = "bg-brand" }: { label: string; nilai: number; maks: number; warna?: string }) {
  const lebar = maks > 0 ? Math.max(2, (nilai / maks) * 100) : 0;
  return (
    <li className="flex items-center gap-3">
      <span className="w-28 shrink-0 truncate text-xs text-ink sm:w-36" title={label}>
        {label}
      </span>
      <span className="h-3 flex-1 overflow-hidden rounded-full bg-brand-tint">
        <span className={`block h-full rounded-full ${warna}`} style={{ width: `${lebar}%` }} />
      </span>
      <span className="w-8 shrink-0 text-right text-xs font-semibold tabular-nums text-ink">{nilai}</span>
    </li>
  );
}

export default function GrafikRespons({ rows, kecamatan }: { rows: Baris[]; kecamatan: Kec[] }) {
  const total = rows.length;
  if (total === 0) {
    return (
      <div className="card">
        <h2 className="text-sm font-semibold">Sebaran responden per kecamatan</h2>
        <p className="mt-3 text-sm text-muted">Belum ada respons valid untuk digrafikkan.</p>
      </div>
    );
  }

  const namaKec = new Map(kecamatan.map((k) => [k.id, k.nama]));
  const perKec = new Map<string, number>();
  let tanpaWilayah = 0;
  for (const r of rows) {
    if (!r.wilayah_id) {
      tanpaWilayah++;
      continue;
    }
    const nama = namaKec.get(r.wilayah_id) ?? "Kecamatan lain";
    perKec.set(nama, (perKec.get(nama) ?? 0) + 1);
  }
  const urut = [...perKec.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const top = urut.slice(0, 10);
  const maksKec = top[0]?.[1] ?? 0;
  const teratas = urut[0];

  const jk = hitung(rows, "jenis_kelamin");
  const jkUrut: [string, string, string][] = [
    ["Laki-laki", "#0f5e5c", "bg-brand"],
    ["Perempuan", "#f2a93b", "bg-accent"],
    ["Belum diisi", "#cbd5e1", "bg-slate-300"],
  ].filter(([k]) => (jk.get(k) ?? 0) > 0 || k !== "Belum diisi") as [string, string, string][];
  const sisaJk = [...jk.entries()]
    .filter(([k]) => !["Laki-laki", "Perempuan", "Belum diisi"].includes(k))
    .reduce((a, [, n]) => a + n, 0);
  const totalJk = (jk.get("Laki-laki") ?? 0) + (jk.get("Perempuan") ?? 0) + (jk.get("Belum diisi") ?? 0) + sisaJk;

  const usia = hitung(rows, "usia");
  const usiaBins = USIA.map((u) => [u, usia.get(penuh(u)) ?? 0] as [string, number]);
  const usiaLain = [...usia.entries()].filter(([k]) => !USIA.some((u) => penuh(u) === k));
  const usiaTampil = [...usiaBins, ...usiaLain.map(([k, n]) => [k, n] as [string, number])];
  const maksUsia = Math.max(1, ...usiaTampil.map(([, n]) => n));

  // donut SVG
  const R = 44;
  const C = 2 * Math.PI * R;
  let acc = 0;
  const segmen = jkUrut.map(([label, warna]) => {
    const n = jk.get(label) ?? 0;
    const porsi = totalJk > 0 ? n / totalJk : 0;
    const s = { label, warna, n, porsi, dash: porsi * C, offset: -acc * C };
    acc += porsi;
    return s;
  });
  if (sisaJk > 0) {
    const porsi = sisaJk / totalJk;
    segmen.push({ label: "Lainnya", warna: "#94a3b8", n: sisaJk, porsi, dash: porsi * C, offset: -acc * C });
  }

  return (
    <>
      <div className="card">
        <h2 className="text-sm font-semibold">Sebaran responden per kecamatan</h2>
        <div className="mt-2 flex flex-wrap gap-2 text-xs">
          <span className="rounded-full bg-brand-tint px-3 py-1 text-brand-dark">
            Kecamatan terisi <strong className="tabular-nums">{perKec.size}</strong> dari {kecamatan.length}
          </span>
          {teratas && (
            <span className="rounded-full bg-accent-tint px-3 py-1 text-accent-dark">
              Terbanyak <strong>{teratas[0]}</strong> · {teratas[1]} responden
            </span>
          )}
          {tanpaWilayah > 0 && (
            <span className="rounded-full bg-slate-800 px-3 py-1 text-muted">
              Tanpa kecamatan <strong className="tabular-nums">{tanpaWilayah}</strong>
            </span>
          )}
        </div>
        {top.length ? (
          <ul className="mt-4 space-y-2.5">
            {top.map(([nama, n]) => (
              <BarisGrafik key={nama} label={nama} nilai={n} maks={maksKec} />
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-muted">Belum ada responden dengan data kecamatan.</p>
        )}
        {urut.length > 10 && (
          <p className="mt-3 text-xs text-muted">Menampilkan 10 kecamatan teratas dari {urut.length}.</p>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card">
          <h2 className="text-sm font-semibold">Komposisi jenis kelamin</h2>
          <div className="mt-4 flex flex-wrap items-center gap-6">
            <svg viewBox="0 0 120 120" className="h-36 w-36 shrink-0" role="img" aria-label="Donut komposisi jenis kelamin">
              <circle cx="60" cy="60" r={R} fill="none" stroke="#e6f3f2" strokeWidth="16" />
              {segmen.map((s) => (
                <circle
                  key={s.label}
                  cx="60"
                  cy="60"
                  r={R}
                  fill="none"
                  stroke={s.warna}
                  strokeWidth="16"
                  strokeDasharray={`${s.dash} ${C - s.dash}`}
                  strokeDashoffset={s.offset}
                  transform="rotate(-90 60 60)"
                />
              ))}
              <text x="60" y="58" textAnchor="middle" className="fill-ink text-[18px] font-semibold">
                {totalJk}
              </text>
              <text x="60" y="72" textAnchor="middle" className="fill-muted text-[9px]">
                responden
              </text>
            </svg>
            <ul className="min-w-40 flex-1 space-y-2 text-sm">
              {segmen.map((s) => (
                <li key={s.label} className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: s.warna }} />
                  <span className="flex-1 text-ink">{s.label}</span>
                  <span className="tabular-nums font-semibold text-ink">{s.n}</span>
                  <span className="w-10 text-right text-xs tabular-nums text-muted">
                    {Math.round(s.porsi * 100)}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="card">
          <h2 className="text-sm font-semibold">Rentang usia responden</h2>
          <div className="mt-4 flex h-40 items-end gap-2 border-b border-line px-1">
            {usiaTampil.map(([label, n]) => (
              <div key={label} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${label}: ${n}`}>
                <span className="text-[11px] font-semibold tabular-nums text-ink">{n}</span>
                <span
                  className="w-full max-w-10 rounded-t-md bg-brand"
                  style={{ height: `${(n / maksUsia) * 100}%` }}
                />
              </div>
            ))}
          </div>
          <div className="mt-1.5 flex gap-2 px-1">
            {usiaTampil.map(([label]) => (
              <span key={label} className="flex-1 text-center text-[10px] leading-tight text-muted">
                {label.replace(" tahun", "")}
              </span>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">Data dari jawaban demografi responden berstatus valid.</p>
        </div>
      </div>
    </>
  );
}
