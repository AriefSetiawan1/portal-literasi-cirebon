// Jaringan ke Supabase dari mesin ini sering lambat / gagal handshake TLS.
// Semua panggilan auth & data diberi batas waktu + satu percobaan ulang.
export function buatFetch(batasMs = 12_000) {
  return async function fetchTangguh(input: RequestInfo | URL, init?: RequestInit) {
    let galat: unknown;
    for (let i = 0; i < 2; i++) {
      try {
        return await fetch(input, { ...init, signal: AbortSignal.timeout(batasMs) });
      } catch (e) {
        galat = e;
      }
    }
    throw galat;
  };
}

export const fetchTangguh = buatFetch();
