import { NextResponse } from "next/server";

// Proksi Nominatim (OpenStreetMap) dari server: User-Agent wajib & laju 1 req/detik.
const UA = "LENTERA-PortalLiterasi-Cirebon/0.1 (Dispusip Kabupaten Cirebon)";
const VIEWBOX = "108.20,-6.30,109.05,-7.10"; // lon_min,lat_max,lon_max,lat_min (sekitar Kabupaten Cirebon)

let terakhir = 0;
async function jeda() {
  const sisa = 1100 - (Date.now() - terakhir);
  if (sisa > 0) await new Promise((r) => setTimeout(r, sisa));
  terakhir = Date.now();
}

type Alamat = {
  village?: string;
  suburb?: string;
  county?: string;
  city_district?: string;
  municipality?: string;
};

export async function GET(req: Request) {
  const u = new URL(req.url);
  const lat = u.searchParams.get("lat");
  const lng = u.searchParams.get("lng");
  const q = u.searchParams.get("q");

  if (!q && !(lat && lng)) {
    return NextResponse.json({ error: "Parameter q atau lat+lng wajib diisi." }, { status: 400 });
  }

  const target =
    lat && lng
      ? `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&accept-language=id&lat=${lat}&lon=${lng}`
      : `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=id&addressdetails=1&accept-language=id&viewbox=${VIEWBOX}&bounded=1&q=${encodeURIComponent(q!)}`;

  await jeda();
  try {
    const r = await fetch(target, {
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(9000),
      cache: "no-store",
    });
    if (!r.ok) return NextResponse.json({ error: "Nominatim menolak permintaan." }, { status: 502 });
    const j = await r.json();

    if (lat && lng) {
      const a: Alamat = j.address ?? {};
      const desa = a.village ?? a.suburb ?? "";
      const kec = a.city_district ?? a.municipality ?? "";
      return NextResponse.json({
        alamat: [j.display_name].filter(Boolean).join(""),
        desa,
        kecamatan: kec,
        label: j.display_name ?? "",
      });
    }

    return NextResponse.json({
      hasil: ((j as { display_name: string; lat: string; lon: string }[]) ?? []).map((x) => ({
        label: x.display_name,
        lat: Number(x.lat),
        lng: Number(x.lon),
      })),
    });
  } catch {
    return NextResponse.json({ error: "Nominatim tidak merespons." }, { status: 504 });
  }
}
