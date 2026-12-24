"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Wrench,
  Users,
  Car,
  Package,
  ArrowLeftRight,
  Truck,
  Database,
  BarChart3,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  AlertTriangle,
  Search,
  KeyRound,
  ChevronLeft,
  Plus,
  Eye,
  EyeOff,
} from "lucide-react";
import type { SessionUser } from "@/lib/auth";
import { NAV_ITEMS, ROLE_LABELS } from "@/lib/rbac";
import { Modal } from "@/components/Modal";
import { BrandMark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeProvider";
import { useToast } from "@/components/ToastProvider";

const ICON_MAP: Record<
  string,
  React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>
> = {
  LayoutDashboard,
  Wrench,
  Users,
  Car,
  Package,
  ArrowLeftRight,
  Truck,
  Database,
  BarChart3,
  ShieldCheck,
};

function getPageTitle(pathname: string): string {
  if (pathname === "/servis/baru") return "Servis Baru";
  if (pathname.endsWith("/invoice")) return "Cetak Nota & Struk";
  if (pathname.startsWith("/servis/")) return "Detail Servis";
  if (pathname.startsWith("/kendaraan/")) return "Riwayat Servis Kendaraan";
  const matched = NAV_ITEMS.find(
    (item) => pathname === item.href || pathname.startsWith(item.href + "/")
  );
  return matched ? matched.label : "Operasional Bengkel";
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "BF";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

interface CmdServisItem {
  id: number;
  noInvoice: string;
  status: string;
  pelanggan: { namaPelanggan: string };
  kendaraan: {
    platNomor: string;
    modelTipe: string;
    merek?: { namaMerek: string };
  };
}

interface CmdPartItem {
  id: number;
  kodeSku: string;
  namaSukuCadang: string;
  stokSaatIni: number;
  stokMinimum: number;
  satuan: string;
}

interface AppShellProps {
  user: SessionUser;
  lowStockCount?: number;
  children: React.ReactNode;
}

export function AppShell({ user, lowStockCount = 0, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { showToast } = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [liveLowStock, setLiveLowStock] = useState(lowStockCount);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);

  // Command Palette (Ctrl+K)
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [cmdLoading, setCmdLoading] = useState(false);
  const [cmdServis, setCmdServis] = useState<CmdServisItem[]>([]);
  const [cmdParts, setCmdParts] = useState<CmdPartItem[]>([]);
  const cmdInputRef = useRef<HTMLInputElement>(null);

  // Modal ganti password mandiri
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [pwForm, setPwForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSaving, setPwSaving] = useState(false);
  const [showPwFields, setShowPwFields] = useState(false);

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user.role));
  const groups = [
    "Operasional",
    "Gudang & Stok",
    "Laporan & Sistem",
  ] as const;
  const canManageStock = user.role === "ADMIN" || user.role === "GUDANG";
  const canAccessServis = user.role !== "GUDANG";
  const pageTitle = getPageTitle(pathname);
  const bengkelName =
    process.env.NEXT_PUBLIC_BENGKEL_NAME || "Bengkel Faye";

  useEffect(() => {
    setLiveLowStock(lowStockCount);
  }, [lowStockCount]);

  useEffect(() => {
    if (!canManageStock) return;
    let active = true;
    async function syncLowStock() {
      try {
        const res = await fetch("/api/suku-cadang?aktif=true&lowStock=true", {
          cache: "no-store",
        });
        if (!res.ok) return;
        const json = await res.json();
        if (active && Array.isArray(json.data)) {
          setLiveLowStock(json.data.length);
        }
      } catch {
        // Ignore transient network errors
      }
    }
    syncLowStock();
    window.addEventListener("bf:stock-changed", syncLowStock);
    return () => {
      active = false;
      window.removeEventListener("bf:stock-changed", syncLowStock);
    };
  }, [canManageStock, pathname]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        if (cmdOpen) setCmdOpen(false);
        if (sidebarOpen) {
          setSidebarOpen(false);
          menuTriggerRef.current?.focus();
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cmdOpen, sidebarOpen]);

  useEffect(() => {
    if (!cmdOpen) return;
    window.setTimeout(() => cmdInputRef.current?.focus(), 20);
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setCmdLoading(true);
      try {
        const qParam = cmdQuery.trim()
          ? `?q=${encodeURIComponent(cmdQuery.trim())}`
          : "";
        const [sRes, pRes] = await Promise.all([
          canAccessServis
            ? fetch(`/api/servis${qParam}`, { signal: controller.signal })
            : Promise.resolve(null),
          fetch(`/api/suku-cadang${qParam}`, { signal: controller.signal }),
        ]);
        const [sJson, pJson] = await Promise.all([
          sRes && sRes.ok ? sRes.json() : Promise.resolve({ data: [] }),
          pRes.ok ? pRes.json() : Promise.resolve({ data: [] }),
        ]);
        setCmdServis(canAccessServis ? (sJson.data || []).slice(0, 5) : []);
        setCmdParts((pJson.data || []).slice(0, 4));
      } catch {
        // Ignore abort errors
      } finally {
        setCmdLoading(false);
      }
    }, 150);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [cmdOpen, cmdQuery, canAccessServis]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwError(null);
    if (pwForm.newPassword.length < 6) {
      setPwError("Password baru minimal 6 karakter.");
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwError("Konfirmasi password baru tidak cocok.");
      return;
    }
    setPwSaving(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: pwForm.currentPassword,
          newPassword: pwForm.newPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setPwError(json.error || "Gagal mengganti password.");
        return;
      }
      setPwModalOpen(false);
      setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      showToast("Password akun berhasil diperbarui.", "success");
    } catch {
      setPwError("Tidak dapat terhubung ke server.");
    } finally {
      setPwSaving(false);
    }
  }

  return (
    <div className="min-h-screen flex ui-canvas relative lg:p-4 lg:gap-5">
      {/* Skip Link untuk navigasi keyboard */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 ui-btn-primary text-sm"
      >
        Lewati ke konten utama
      </a>

      {/* Backdrop Mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 lg:hidden no-print"
          style={{ backgroundColor: "var(--scrim)" }}
          aria-hidden="true"
          onClick={() => {
            setSidebarOpen(false);
            menuTriggerRef.current?.focus();
          }}
        />
      )}

      {/* Floating Island Sidebar */}
      <aside
        aria-label="Navigasi Bengkel Faye"
        className={`ui-float no-print fixed lg:sticky top-3 lg:top-4 left-3 lg:left-0 z-40 h-[calc(100dvh-24px)] lg:h-[calc(100dvh-32px)] flex flex-col shrink-0 transition-all duration-200 overflow-hidden ${
          collapsed ? "w-[252px] lg:w-[78px]" : "w-[252px]"
        } ${
          sidebarOpen
            ? "translate-x-0"
            : "-translate-x-[120%] lg:translate-x-0"
        }`}
      >
        {/* Brand Header */}
        <div className="px-4 pt-4 pb-2 flex items-center justify-between gap-2">
          <Link
            href="/dashboard"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-3 min-w-0"
          >
            <BrandMark size={36} />
            <div className={`min-w-0 ${collapsed ? "lg:hidden" : ""}`}>
              <p className="font-bold text-base tracking-tight leading-tight truncate">
                {bengkelName}
              </p>
              <p className="text-xs ui-muted truncate">Mobil &amp; Motor</p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
            className="hidden lg:inline-flex items-center justify-center w-9 h-9 ui-btn-soft shrink-0"
          >
            <ChevronLeft
              className={`w-4 h-4 transition-transform duration-200 ${
                collapsed ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => {
              setSidebarOpen(false);
              menuTriggerRef.current?.focus();
            }}
            className="lg:hidden min-w-[44px] min-h-[44px] inline-flex items-center justify-center ui-btn-soft shrink-0"
            aria-label="Tutup menu navigasi"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-1.5 space-y-3.5 ui-scroll-thin">
          {groups.map((group) => {
            const items = visibleNav.filter((i) => i.group === group);
            if (items.length === 0) return null;
            return (
              <div key={group}>
                <p
                  className={`px-3 mb-1 text-[11px] font-semibold ui-muted ${
                    collapsed ? "lg:hidden" : ""
                  }`}
                >
                  {group}
                </p>
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = ICON_MAP[item.icon] || LayoutDashboard;
                    const active =
                      pathname === item.href ||
                      (item.href !== "/dashboard" &&
                        pathname.startsWith(item.href + "/"));
                    const hasLowStockAlert =
                      item.href === "/suku-cadang" &&
                      canManageStock &&
                      liveLowStock > 0;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        title={
                          hasLowStockAlert
                            ? `${item.label} (${liveLowStock} stok menipis)`
                            : item.label
                        }
                        aria-label={
                          hasLowStockAlert
                            ? `${item.label}, ${liveLowStock} stok menipis`
                            : item.label
                        }
                        aria-current={active ? "page" : undefined}
                        onClick={() => setSidebarOpen(false)}
                        className={`ui-nav-btn relative min-h-[44px] lg:min-h-[38px] flex items-center justify-between gap-2.5 px-3 py-2 lg:py-1.5 text-sm ${
                          active ? "is-active" : ""
                        } ${collapsed ? "lg:justify-center lg:px-0" : ""}`}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <span className="relative inline-flex shrink-0">
                            <Icon
                              aria-hidden={true}
                              className="w-[18px] h-[18px] shrink-0"
                            />
                            {hasLowStockAlert && collapsed && (
                              <span
                                className="hidden lg:block absolute -top-1 -right-1 w-2 h-2 rounded-full"
                                style={{ backgroundColor: "var(--danger-solid)" }}
                                aria-hidden="true"
                              />
                            )}
                          </span>
                          <span
                            className={`truncate ${
                              collapsed ? "lg:hidden" : ""
                            }`}
                          >
                            {item.label}
                          </span>
                        </span>
                        {hasLowStockAlert && (
                          <span
                            className={`ui-tag st-DANGER font-tech !py-0.5 !px-2 !text-[11px] ${
                              collapsed ? "lg:hidden" : ""
                            }`}
                          >
                            {liveLowStock}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* User Footer */}
        <div className="p-3 space-y-2 border-t ui-divider">
          <div className="ui-soft p-2.5 flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center font-semibold text-xs shrink-0"
              style={{
                background: "var(--bg-hero-solid)",
                color: "var(--hero-fg)",
              }}
            >
              {getInitials(user.namaLengkap)}
            </div>
            <div className={`min-w-0 flex-1 ${collapsed ? "lg:hidden" : ""}`}>
              <p className="text-xs font-bold truncate leading-tight">
                {user.namaLengkap}
              </p>
              <p className="text-[11px] ui-muted truncate">
                {ROLE_LABELS[user.role]}
              </p>
            </div>
          </div>
          <div
            className={`grid gap-1.5 ${
              collapsed ? "lg:grid-cols-1" : "grid-cols-2"
            }`}
          >
            <button
              type="button"
              title="Ganti Password"
              aria-label="Ganti Password"
              onClick={() => {
                setPwError(null);
                setPwForm({
                  currentPassword: "",
                  newPassword: "",
                  confirmPassword: "",
                });
                setPwModalOpen(true);
              }}
              className="ui-btn-soft min-h-[44px] flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs"
            >
              <KeyRound className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className={collapsed ? "lg:hidden" : ""}>Password</span>
            </button>
            <button
              type="button"
              title="Keluar"
              aria-label="Keluar dari akun"
              onClick={handleLogout}
              disabled={loggingOut}
              className="ui-btn-soft min-h-[44px] flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs"
              style={{ color: "var(--st-danger-fg)" }}
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className={collapsed ? "lg:hidden" : ""}>
                {loggingOut ? "..." : "Keluar"}
              </span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 px-3 sm:px-5 lg:px-2 pb-24 lg:pb-6">
        {/* Top Action Bar */}
        <header className="no-print sticky top-0 z-20 pt-3 pb-3 lg:pt-0 mb-3" style={{ background: "transparent" }}>
          <div className="ui-float px-3.5 sm:px-5 py-2.5 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                ref={menuTriggerRef}
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-expanded={sidebarOpen}
                aria-label="Buka menu navigasi"
                className="lg:hidden min-h-[44px] px-3 inline-flex items-center gap-2 ui-btn-soft text-xs shrink-0"
              >
                <Menu className="w-4 h-4" aria-hidden="true" />
                <span>Menu</span>
              </button>
              <div className="min-w-0">
                <p className="text-sm sm:text-base font-bold tracking-tight truncate">
                  {pageTitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                className="hidden xl:inline-flex items-center justify-between gap-3 px-3.5 min-h-[40px] w-60 2xl:w-64 ui-btn-soft text-xs font-normal"
              >
                <span className="inline-flex items-center gap-2 ui-muted truncate">
                  <Search className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {canAccessServis
                      ? "Cari plat, nota, stok..."
                      : "Cari SKU, stok, rak..."}
                  </span>
                </span>
                <kbd className="font-tech text-[11px] px-1.5 py-0.5 rounded-[6px] ui-card shrink-0">
                  Ctrl K
                </kbd>
              </button>

              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                aria-label="Cari cepat plat atau suku cadang (Ctrl+K)"
                title="Cari Cepat (Ctrl+K)"
                className="xl:hidden inline-flex items-center justify-center min-w-[40px] min-h-[40px] ui-btn-soft"
              >
                <Search className="w-4 h-4" aria-hidden="true" />
              </button>

              <ThemeToggle />

              {canManageStock && liveLowStock > 0 && (
                <Link
                  href="/suku-cadang?lowStock=true"
                  title={`${liveLowStock} SKU stok menipis`}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-[11px] text-xs font-semibold st-DANGER whitespace-nowrap"
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="xl:hidden">{liveLowStock} Menipis</span>
                  <span className="hidden xl:inline">{liveLowStock} Stok Menipis</span>
                </Link>
              )}

              {(user.role === "ADMIN" || user.role === "KASIR") && (
                <Link
                  href="/servis/baru"
                  className="ui-btn-primary inline-flex items-center gap-1.5 px-3.5 sm:px-4 min-h-[44px] sm:min-h-[40px] text-xs whitespace-nowrap"
                >
                  <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">Servis Baru</span>
                  <span className="sm:hidden">Baru</span>
                </Link>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main
          id="main-content"
          className="flex-1 w-full max-w-[1440px] mx-auto overflow-x-clip"
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Dock */}
      <nav
        aria-label="Navigasi cepat ponsel"
        className="no-print lg:hidden fixed bottom-3 left-3 right-3 z-30 ui-float px-2 py-1.5 grid grid-cols-4 gap-1"
      >
        <Link
          href="/dashboard"
          className={`ui-nav-btn min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[11px] ${
            pathname === "/dashboard" ? "is-active" : ""
          }`}
        >
          <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
          <span>Dashboard</span>
        </Link>
        {canAccessServis ? (
          <Link
            href="/servis"
            className={`ui-nav-btn min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[11px] ${
              pathname.startsWith("/servis") ? "is-active" : ""
            }`}
          >
            <Wrench className="w-4 h-4" aria-hidden="true" />
            <span>Servis</span>
          </Link>
        ) : (
          <Link
            href="/mutasi-stok"
            className={`ui-nav-btn min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[11px] ${
              pathname.startsWith("/mutasi-stok") ? "is-active" : ""
            }`}
          >
            <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
            <span>Mutasi</span>
          </Link>
        )}
        <Link
          href="/suku-cadang"
          className={`ui-nav-btn min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[11px] ${
            pathname.startsWith("/suku-cadang") ? "is-active" : ""
          }`}
        >
          <Package className="w-4 h-4" aria-hidden="true" />
          <span>Stok</span>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="ui-nav-btn min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[11px]"
        >
          <Menu className="w-4 h-4" aria-hidden="true" />
          <span>Menu</span>
        </button>
      </nav>

      {/* Command Palette Modal (Ctrl+K) */}
      {cmdOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pencarian cepat Bengkel Faye"
          className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-16 backdrop-blur-sm"
          style={{ backgroundColor: "var(--scrim)" }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setCmdOpen(false);
          }}
        >
          <div className="ui-float w-full max-w-lg overflow-hidden">
            <div className="p-3.5 border-b ui-divider flex items-center gap-3">
              <Search className="w-4 h-4 ui-muted shrink-0" aria-hidden="true" />
              <label htmlFor="cmd-palette-input" className="sr-only">
                Cari plat nomor, nomor nota, pelanggan, atau suku cadang
              </label>
              <input
                ref={cmdInputRef}
                id="cmd-palette-input"
                type="text"
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && cmdQuery.trim()) {
                    setCmdOpen(false);
                    router.push(
                      canAccessServis
                        ? `/servis?q=${encodeURIComponent(cmdQuery.trim())}`
                        : "/suku-cadang"
                    );
                  }
                }}
                placeholder={
                  canAccessServis
                    ? "Ketik plat nomor, nomor nota, pelanggan, atau SKU..."
                    : "Ketik nama suku cadang, SKU, atau lokasi rak..."
                }
                className="w-full bg-transparent text-sm rounded-lg px-2 py-1 focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2"
                style={{ color: "var(--text-primary)" }}
              />
              <button
                type="button"
                onClick={() => setCmdOpen(false)}
                className="ui-btn-soft px-2.5 min-h-[34px] text-xs font-tech shrink-0"
              >
                ESC
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2 space-y-1">
              {cmdLoading ? (
                <p className="p-4 text-center text-xs ui-muted">
                  Mencari data bengkel...
                </p>
              ) : cmdServis.length === 0 && cmdParts.length === 0 ? (
                <p className="p-4 text-center text-xs ui-muted">
                  Tidak ada transaksi atau suku cadang yang cocok.
                </p>
              ) : (
                <>
                  {cmdServis.map((wo) => (
                    <button
                      key={`wo-${wo.id}`}
                      type="button"
                      onClick={() => {
                        setCmdOpen(false);
                        router.push(`/servis/${wo.id}`);
                      }}
                      className="w-full text-left px-3.5 min-h-[44px] ui-btn-ghost flex items-center justify-between gap-2"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className="ui-plate">{wo.kendaraan.platNomor}</span>
                        <span className="truncate text-xs">
                          <strong>{wo.pelanggan.namaPelanggan}</strong> ·{" "}
                          {wo.kendaraan.merek?.namaMerek} {wo.kendaraan.modelTipe}
                        </span>
                      </span>
                      <span className="font-tech text-xs ui-muted shrink-0">
                        {wo.noInvoice}
                      </span>
                    </button>
                  ))}
                  {cmdParts.map((part) => (
                    <button
                      key={`part-${part.id}`}
                      type="button"
                      onClick={() => {
                        setCmdOpen(false);
                        router.push("/suku-cadang");
                      }}
                      className="w-full text-left px-3.5 min-h-[44px] ui-btn-ghost flex items-center justify-between gap-2"
                    >
                      <span className="text-xs truncate">
                        <strong>Stok:</strong> {part.namaSukuCadang}{" "}
                        <span className="font-tech ui-muted">({part.kodeSku})</span>
                      </span>
                      <span
                        className={`ui-tag font-tech shrink-0 !py-0.5 !px-2 !text-[11px] ${
                          part.stokSaatIni <= part.stokMinimum
                            ? "st-DANGER"
                            : "st-DIBAYAR"
                        }`}
                      >
                        {part.stokSaatIni} {part.satuan}
                      </span>
                    </button>
                  ))}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Ganti Password Mandiri */}
      <Modal
        open={pwModalOpen}
        onClose={() => setPwModalOpen(false)}
        title="Ganti Password Akun"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleChangePassword} className="p-6 space-y-4">
          {pwError && (
            <div
              role="alert"
              className="p-3 rounded-[11px] st-DANGER text-xs font-medium"
            >
              {pwError}
            </div>
          )}
          <div>
            <label
              htmlFor="pw-current"
              className="block text-xs font-semibold ui-muted mb-1.5"
            >
              Password Saat Ini *
            </label>
            <div className="relative">
              <input
                id="pw-current"
                type={showPwFields ? "text" : "password"}
                required
                autoComplete="current-password"
                value={pwForm.currentPassword}
                onChange={(e) =>
                  setPwForm({ ...pwForm, currentPassword: e.target.value })
                }
                className="ui-input w-full min-h-[44px] pl-3.5 pr-11 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPwFields((v) => !v)}
                aria-label={showPwFields ? "Sembunyikan password" : "Lihat password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg ui-muted hover:opacity-80"
              >
                {showPwFields ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
          <div>
            <label
              htmlFor="pw-new"
              className="block text-xs font-semibold ui-muted mb-1.5"
            >
              Password Baru (min. 6 karakter) *
            </label>
            <input
              id="pw-new"
              type={showPwFields ? "text" : "password"}
              required
              minLength={6}
              autoComplete="new-password"
              value={pwForm.newPassword}
              onChange={(e) =>
                setPwForm({ ...pwForm, newPassword: e.target.value })
              }
              className="ui-input w-full min-h-[44px] px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="pw-confirm"
              className="block text-xs font-semibold ui-muted mb-1.5"
            >
              Ulangi Password Baru *
            </label>
            <input
              id="pw-confirm"
              type={showPwFields ? "text" : "password"}
              required
              minLength={6}
              autoComplete="new-password"
              value={pwForm.confirmPassword}
              onChange={(e) =>
                setPwForm({ ...pwForm, confirmPassword: e.target.value })
              }
              className="ui-input w-full min-h-[44px] px-3.5 py-2 text-sm"
            />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPwModalOpen(false)}
              className="ui-btn-soft min-h-[44px] px-4 py-2 text-sm"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={pwSaving}
              className="ui-btn-primary min-h-[44px] px-5 py-2 text-sm"
            >
              {pwSaving ? "Menyimpan..." : "Simpan Password"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
