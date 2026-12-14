"use server";

import { createClient } from "@/lib/supabase/server";

export type JawabanKirim = { kode_soal: string; opsi_id?: string; nilai_wilayah?: string };

export async function kirimSurvei(
  instrumenId: string,
  jawaban: JawabanKirim[],
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  if (!instrumenId || !Array.isArray(jawaban) || jawaban.length === 0) {
    return { ok: false, error: "Jawaban kosong." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("kirim_survei", {
    p_instrumen: instrumenId,
    p_jawaban: jawaban,
  });

  if (error) return { ok: false, error: error.message };
  return { ok: true, id: data as string };
}
