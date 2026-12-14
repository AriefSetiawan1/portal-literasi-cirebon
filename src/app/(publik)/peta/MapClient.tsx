"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

export type Titik = {
  id: string;
  nama: string;
  alamat: string | null;
  lat: number;
  lng: number;
  deskripsi: string | null;
};

export default function MapClient({ titik }: { titik: Titik[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<unknown>(null);

  useEffect(() => {
    let map: import("leaflet").Map | undefined;
    let batal = false;

    (async () => {
      const L = (await import("leaflet")).default;
      if (batal || !ref.current || mapRef.current) return;

      map = L.map(ref.current, { scrollWheelZoom: false }).setView([-6.732, 108.5523], 10);
      mapRef.current = map;

      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        attribution: "© OpenStreetMap",
      }).addTo(map);

      const ikon = L.divIcon({
        className: "",
        html: '<div style="width:14px;height:14px;border-radius:50%;background:#0f5e5c;border:2px solid #e6f3f2;box-shadow:0 0 0 3px rgba(15,94,92,.22)"></div>',
        iconSize: [14, 14],
        iconAnchor: [7, 7],
      });

      titik.forEach((t) => {
        L.marker([t.lat, t.lng], { icon: ikon })
          .addTo(map!)
          .bindPopup(
            `<strong>${t.nama}</strong><br/>${t.alamat ?? ""}${
              t.deskripsi ? `<br/><span style="color:#64748b">${t.deskripsi}</span>` : ""
            }`,
          );
      });

      if (titik.length) {
        map.fitBounds(
          titik.map((t) => [t.lat, t.lng]) as [number, number][],
          { padding: [40, 40], maxZoom: 13 },
        );
      }
    })();

    return () => {
      batal = true;
      map?.remove();
      mapRef.current = null;
    };
  }, [titik]);

  return <div ref={ref} className="h-[460px] w-full rounded-xl border border-slate-800 z-0" />;
}
