import FormLogin from "./FormLogin";


export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; pesan?: string }>;
}) {
  const { next, pesan } = await searchParams;
  const pesanAwal = pesan === "nonaktif" ? "Akun Anda dinonaktifkan admin Dispusip." : null;

  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-2xl font-semibold tracking-tight">Masuk</h1>
      <p className="mt-1 text-sm text-slate-500">
        Untuk admin Dispusip/Disarpus dan pengelola taman baca.
      </p>
      <FormLogin next={next ?? ""} pesanAwal={pesanAwal} />
      <p className="mt-4 text-xs text-slate-600">
        Masyarakat tidak perlu akun untuk mengisi survei atau melihat data publik.
      </p>
    </div>
  );
}
