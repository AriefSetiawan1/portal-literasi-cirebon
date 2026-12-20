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
      <FormLogin next={next ?? ""} pesanAwal={pesanAwal} />
      <p className="mt-4 text-xs text-slate-600">
        Masyarakat tidak perlu akun untuk mengisi survei atau melihat data publik.
      </p>
    </div>
  );
}
