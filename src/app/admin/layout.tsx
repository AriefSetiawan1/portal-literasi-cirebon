import { wajibAdmin } from "@/lib/auth";
import DashboardShell, { type MenuItem } from "@/components/DashboardShell";

const MENU: MenuItem[] = [
  { href: "/admin", label: "Dashboard", ikon: "dashboard" },
  { href: "/admin/respons", label: "Data survei", ikon: "analytics" },
  { href: "/admin/instrumen", label: "Instrumen", ikon: "clipboard" },
  { href: "/admin/pengajuan", label: "Pengajuan", ikon: "inbox" },
  { href: "/admin/taman-baca", label: "Taman baca", ikon: "book" },
  { href: "/admin/berita-acara", label: "Berita acara", ikon: "file" },
  { href: "/admin/akun", label: "Akun", ikon: "users" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { profil } = await wajibAdmin();

  return (
    <DashboardShell role="admin" kicker="Admin Dispusip" menu={MENU} nama={profil.nama}>
      {children}
    </DashboardShell>
  );
}
