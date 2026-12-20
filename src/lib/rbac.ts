import type { RoleName } from "@prisma/client";

export interface NavItem {
  label: string;
  href: string;
  icon: string;
  roles: RoleName[];
  group: "Operasional" | "Gudang & Stok" | "Laporan & Sistem";
}

export const NAV_ITEMS: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: "LayoutDashboard",
    roles: ["ADMIN", "KASIR", "MEKANIK", "GUDANG"],
    group: "Operasional",
  },
  {
    label: "Servis",
    href: "/servis",
    icon: "Wrench",
    roles: ["ADMIN", "KASIR", "MEKANIK", "GUDANG"],
    group: "Operasional",
  },
  {
    label: "Pelanggan",
    href: "/pelanggan",
    icon: "Users",
    roles: ["ADMIN", "KASIR", "MEKANIK"],
    group: "Operasional",
  },
  {
    label: "Kendaraan",
    href: "/kendaraan",
    icon: "Car",
    roles: ["ADMIN", "KASIR", "MEKANIK"],
    group: "Operasional",
  },
  {
    label: "Suku Cadang",
    href: "/suku-cadang",
    icon: "Package",
    roles: ["ADMIN", "KASIR", "MEKANIK", "GUDANG"],
    group: "Gudang & Stok",
  },
  {
    label: "Mutasi Stok",
    href: "/mutasi-stok",
    icon: "ArrowLeftRight",
    roles: ["ADMIN", "GUDANG"],
    group: "Gudang & Stok",
  },
  {
    label: "Supplier",
    href: "/supplier",
    icon: "Truck",
    roles: ["ADMIN", "GUDANG"],
    group: "Gudang & Stok",
  },
  {
    label: "Katalog & Tarif",
    href: "/master",
    icon: "Database",
    roles: ["ADMIN", "KASIR", "GUDANG"],
    group: "Laporan & Sistem",
  },
  {
    label: "Laporan",
    href: "/laporan",
    icon: "BarChart3",
    roles: ["ADMIN", "KASIR", "GUDANG"],
    group: "Laporan & Sistem",
  },
  {
    label: "Pengguna & Mekanik",
    href: "/pengguna",
    icon: "ShieldCheck",
    roles: ["ADMIN"],
    group: "Laporan & Sistem",
  },
];

export const ROUTE_PERMISSIONS: Array<{ prefix: string; roles: RoleName[] }> = [
  { prefix: "/pengguna", roles: ["ADMIN"] },
  { prefix: "/mutasi-stok", roles: ["ADMIN", "GUDANG"] },
  { prefix: "/supplier", roles: ["ADMIN", "GUDANG"] },
  { prefix: "/laporan", roles: ["ADMIN", "KASIR", "GUDANG"] },
  { prefix: "/master", roles: ["ADMIN", "KASIR", "GUDANG"] },
  { prefix: "/pelanggan", roles: ["ADMIN", "KASIR", "MEKANIK"] },
  { prefix: "/kendaraan", roles: ["ADMIN", "KASIR", "MEKANIK"] },
  { prefix: "/suku-cadang", roles: ["ADMIN", "KASIR", "MEKANIK", "GUDANG"] },
  { prefix: "/servis/baru", roles: ["ADMIN", "KASIR"] },
  { prefix: "/servis", roles: ["ADMIN", "KASIR", "MEKANIK", "GUDANG"] },
  { prefix: "/dashboard", roles: ["ADMIN", "KASIR", "MEKANIK", "GUDANG"] },
];

export const ROLE_LABELS: Record<RoleName, string> = {
  ADMIN: "Administrator",
  KASIR: "Kasir / Advisor",
  MEKANIK: "Mekanik",
  GUDANG: "Staff Gudang",
};

export function canAccessPath(pathname: string, role: RoleName): boolean {
  const rule = ROUTE_PERMISSIONS.find((r) => pathname.startsWith(r.prefix));
  if (!rule) return true;
  return rule.roles.includes(role);
}
