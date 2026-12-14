import { wajibAdmin } from "@/lib/auth";
import DashboardShell, { type MenuItem } from "@/components/DashboardShell";

const MENU: MenuItem[] = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/respons", label: "Data survei" },
  { href: "/admin/instrumen", label: "Instrumen" },
  { href: "/admin/pengajuan", label: "Pengajuan" },
  { href: "/admin/taman-baca", label: "Taman baca" },
  { href: "/admin/berita-acara", label: "Berita acara" },
  { href: "/admin/akun", label: "Akun" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { profil } = await wajibAdmin();

  return (
    <DashboardShell role="admin" kicker="Admin Dispusip" menu={MENU} nama={profil.nama}>
      {children}
    </DashboardShell>
  );
}
