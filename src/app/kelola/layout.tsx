import { wajibPengelola } from "@/lib/auth";
import DashboardShell, { type MenuItem } from "@/components/DashboardShell";

const MENU: MenuItem[] = [
  { href: "/kelola", label: "Dashboard" },
  { href: "/kelola/pengajuan", label: "Ajukan data" },
  { href: "/kelola/berita-acara", label: "Berita acara" },
];

export default async function KelolaLayout({ children }: { children: React.ReactNode }) {
  const { profil } = await wajibPengelola();

  return (
    <DashboardShell role="pengelola" kicker="Pengelola" menu={MENU} nama={profil.nama}>
      {children}
    </DashboardShell>
  );
}
