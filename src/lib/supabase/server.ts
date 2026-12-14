import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { fetchTangguh } from "./fetch";

export async function createClient() {
  const store = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: { fetch: fetchTangguh },
      cookies: {
        getAll: () => store.getAll(),
        setAll: (list) => {
          try {
            list.forEach(({ name, value, options }) => store.set(name, value, options));
          } catch {
            // dipanggil dari Server Component: cookie tidak bisa ditulis, middleware yang urus
          }
        },
      },
    },
  );
}
