"use client";

import { useActionState } from "react";
import { masuk } from "./actions";

export default function FormLogin({ next, pesanAwal }: { next: string; pesanAwal?: string | null }) {
  const [pesan, aksi, pending] = useActionState(masuk, pesanAwal ?? null);

  return (
    <form action={aksi} className="card mt-6 space-y-4">
      <input type="hidden" name="next" value={next} />
      <div>
        <label className="label" htmlFor="email">
          Email
        </label>
        <input id="email" name="email" type="email" autoComplete="username" className="input" required />
      </div>
      <div>
        <label className="label" htmlFor="password">
          Kata sandi
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          className="input"
          required
        />
      </div>
      {pesan && (
        <p className="rounded-lg border border-red-900 bg-red-950/40 px-3 py-2 text-xs text-red-200">
          {pesan}
        </p>
      )}
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? "Memproses…" : "Masuk"}
      </button>
    </form>
  );
}
