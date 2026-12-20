import { wajibPengelola } from "@/lib/auth";
import DashboardShell, { type MenuItem } from "@/components/DashboardShell";

const MENU: MenuItem[] = [
  { href: "/kelola", label: "Dashboard", ikon: "dashboard" },
  { href: "/kelola/kegiatan", label: "Kegiatan", ikon: "calendar" },
  { href: "/kelola/pengajuan", label: "Ajukan taman baca", ikon: "clipboard" },
  { href: "/kelola/berita-acara", label: "Berita acara", ikon: "file" },
];

export default async function KelolaLayout({ children }: { children: React.ReactNode }) {
  const { profil } = await wajibPengelola();

  return (
    <DashboardShell role="pengelola" kicker="Pengelola" menu={MENU} nama={profil.nama}>
      {children}
    </DashboardShell>
  );
}
