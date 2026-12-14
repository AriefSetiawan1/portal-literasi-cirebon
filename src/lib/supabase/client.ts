"use client";

import { createBrowserClient } from "@supabase/ssr";
import { buatFetch } from "./fetch";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { global: { fetch: buatFetch(10_000) } },
  );
}
