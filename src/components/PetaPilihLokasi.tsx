"use client";

import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";

type Kec = { id: string; nama: string };
type Hasil = { label: string; lat: number; lng: number };
type Awal = { lat?: number | null; lng?: number | null; alamat?: string | null; kecamatan_id?: string | null };

export default function PetaPilihLokasi({ kecamatan, awal }: { kecamatan: Kec[]; awal?: Awal }) {
  const divRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const pinRef = useRef<import("leaflet").Marker | null>(null);
  const pasangRef = useRef<(la: number, ln: number) => void>(() => {});

  const [lat, setLat] = useState(awal?.lat != null ? String(awal.lat) : "");
  const [lng, setLng] = useState(awal?.lng != null ? String(awal.lng) : "");
  const [alamat, setAlamat] = useState(awal?.alamat ?? "");
  const [kecId, setKecId] = useState(awal?.kecamatan_id ?? "");
  const [cari, setCari] = useState("");
  const [hasil, setHasil] = useState<Hasil[]>([]);
  const [status, setStatus] = useState("Klik peta atau geser pin untuk menandai lokasi.");

  async function reverse(la: number, ln: number) {
    setStatus("Mengambil alamat dari titik…");
    try {
      const r = await fetch(`/api/geocode?lat=${la}&lng=${ln}`);
      const j = await r.json();
      if (j.alamat) setAlamat(j.alamat);
      const teks = String(j.label ?? j.alamat ?? "").toLowerCase();
      const cocok = kecamatan.find((k) => teks.includes(k.nama.toLowerCase()));
      if (cocok) setKecId(cocok.id);
      setStatus(j.alamat ? "Alamat terisi otomatis — koreksi bila perlu." : "Alamat tidak ditemukan, isi manual.");
    } catch {
      setStatus("Alamat tidak bisa diambil otomatis, isi manual.");
    }
  }

  useEffect(() => {
    let batal = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (batal || !divRef.current || mapRef.current) return;

      const map = L.map(divRef.current, { scrollWheelZoom: false }).setView([-6.732, 108.5523], 10);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      mapRef.current = map;

      const ikon = L.divIcon({
        className: "",
        html: '<span style="display:block;width:22px;height:22px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#0F5E5C;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)"></span>',
        iconSize: [22, 22],
        iconAnchor: [11, 22],
      });

      const pasang = (la: number, ln: number) => {
        setLat(la.toFixed(6));
        setLng(ln.toFixed(6));
        if (!pinRef.current) {
          const m = L.marker([la, ln], { icon: ikon, draggable: true }).addTo(map);
          m.on("dragend", () => {
            const p = m.getLatLng();
            setLat(p.lat.toFixed(6));
            setLng(p.lng.toFixed(6));
            reverse(p.lat, p.lng);
          });
          pinRef.current = m;
        } else {
          pinRef.current.setLatLng([la, ln]);
        }
        map.setView([la, ln], Math.max(map.getZoom(), 15));
        reverse(la, ln);
      };

      pasangRef.current = pasang;
      map.on("click", (e) => pasang(e.latlng.lat, e.latlng.lng));

      if (awal?.lat != null && awal?.lng != null) {
        setStatus("Pin menandai lokasi tersimpan — klik peta atau geser pin untuk memindahkan.");
        const m = L.marker([awal.lat, awal.lng], { icon: ikon, draggable: true }).addTo(map);
        m.on("dragend", () => {
          const p = m.getLatLng();
          setLat(p.lat.toFixed(6));
          setLng(p.lng.toFixed(6));
          reverse(p.lat, p.lng);
        });
        pinRef.current = m;
        map.setView([awal.lat, awal.lng], 13);
      }
    })();

    return () => {
      batal = true;
      mapRef.current?.remove();
      mapRef.current = null;
      pinRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function cariLokasi() {
    if (!cari.trim()) return;
    setStatus("Mencari lokasi…");
    setHasil([]);
    try {
      const r = await fetch(`/api/geocode?q=${encodeURIComponent(cari.trim())}`);
      const j = await r.json();
      if (j.error) return setStatus(j.error);
      setHasil(j.hasil ?? []);
      setStatus(j.hasil?.length ? `${j.hasil.length} hasil di sekitar Kabupaten Cirebon.` : "Tidak ditemukan di sekitar Kabupaten Cirebon.");
    } catch {
      setStatus("Pencarian gagal, coba lagi.");
    }
  }

  return (
    <div className="space-y-3 sm:col-span-2">
      <div className="flex flex-wrap gap-2">
        <input
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              cariLokasi();
            }
          }}
          placeholder="Cari nama tempat / jalan / desa"
          className="input flex-1"
          aria-label="Cari lokasi"
        />
        <button type="button" onClick={cariLokasi} className="btn btn-ghost">
          Cari
        </button>
      </div>

      {hasil.length > 0 && (
        <ul className="divide-y divide-line rounded-lg border border-line">
          {hasil.map((h) => (
            <li key={`${h.lat},${h.lng}`}>
              <button
                type="button"
                onClick={() => {
                  pasangRef.current(h.lat, h.lng);
                  setHasil([]);
                }}
                className="block w-full px-3 py-2 text-left text-xs text-ink hover:bg-brand-tint"
              >
                {h.label}
              </button>
            </li>
          ))}
        </ul>
      )}

      <div ref={divRef} className="h-72 w-full rounded-lg border border-line" />

      <p className="text-xs text-muted">{status}</p>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="sm:col-span-2">
          <span className="label">Alamat</span>
          <input
            id="alamat"
            name="alamat"
            value={alamat}
            onChange={(e) => setAlamat(e.target.value)}
            className="input"
            placeholder="Terisi otomatis setelah pin dipasang"
          />
        </label>
        <label>
          <span className="label">Kecamatan</span>
          <select
            id="kecamatan_id"
            name="kecamatan_id"
            value={kecId}
            onChange={(e) => setKecId(e.target.value)}
            className="input"
          >
            <option value="">—</option>
            {kecamatan.map((k) => (
              <option key={k.id} value={k.id}>
                {k.nama}
              </option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label>
            <span className="label">Latitude</span>
            <input
              id="lat"
              name="lat"
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              onBlur={() => {
                const la = Number(lat);
                const ln = Number(lng);
                if (lat && lng && Number.isFinite(la) && Number.isFinite(ln)) pasangRef.current(la, ln);
              }}
              className="input"
              inputMode="decimal"
            />
          </label>
          <label>
            <span className="label">Longitude</span>
            <input
              id="lng"
              name="lng"
              value={lng}
              onChange={(e) => setLng(e.target.value)}
              onBlur={() => {
                const la = Number(lat);
                const ln = Number(lng);
                if (lat && lng && Number.isFinite(la) && Number.isFinite(ln)) pasangRef.current(la, ln);
              }}
              className="input"
              inputMode="decimal"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
