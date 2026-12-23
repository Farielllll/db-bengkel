"use client";

import React, { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, Mail, AlertCircle, Shield, Eye, EyeOff } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeProvider";

const DEMO_ACCOUNTS = [
  { role: "Administrator", email: "admin@bengkel.id", desc: "Kelola seluruh operasional" },
  { role: "Kasir / Advisor", email: "kasir@bengkel.id", desc: "Servis, bayar & nota" },
  { role: "Mekanik", email: "mekanik@bengkel.id", desc: "Daftar tugas & progres servis" },
  { role: "Staff Gudang", email: "gudang@bengkel.id", desc: "Suku cadang & mutasi stok" },
];

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const showDemoAccounts = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";

  const bengkelName =
    process.env.NEXT_PUBLIC_BENGKEL_NAME || "Bengkel Faye";
  const bengkelAddress =
    process.env.NEXT_PUBLIC_BENGKEL_ADDRESS ||
    "Jl. Raya Otomotif No. 88, Jakarta Selatan";
  const bengkelPhone =
    process.env.NEXT_PUBLIC_BENGKEL_PHONE || "021-7890-1234 / 0812-3456-7890";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Email atau password tidak sesuai.");
        return;
      }
      const safeTarget =
        redirectParam &&
        redirectParam.startsWith("/") &&
        !redirectParam.startsWith("//") &&
        redirectParam !== "/login"
          ? redirectParam
          : "/dashboard";
      router.push(safeTarget);
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen ui-canvas flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-4xl grid md:grid-cols-5 ui-float overflow-hidden">
        {/* Left Brand Panel */}
        <div
          className="md:col-span-2 p-8 flex flex-col justify-between gap-8 md:border-r ui-divider"
          style={{ background: "var(--bg-hero)", color: "var(--hero-fg)" }}
        >
          <div>
            <div className="mb-6">
              <BrandMark size={44} surface="translucent" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight leading-snug">
              {bengkelName}
            </h1>
            <p
              className="mt-2 text-sm leading-relaxed"
              style={{ color: "var(--hero-muted)" }}
            >
              Portal operasional bengkel mobil &amp; motor.
            </p>
          </div>

          <div
            className="pt-5 border-t space-y-1.5 text-xs"
            style={{
              borderColor: "rgba(255, 255, 255, 0.1)",
              color: "var(--hero-muted)",
            }}
          >
            <p className="font-semibold" style={{ color: "var(--hero-fg)" }}>
              {bengkelAddress}
            </p>
            <p className="font-tech">Telp: {bengkelPhone}</p>
            <p className="pt-1 opacity-75">Akses khusus staf internal bengkel</p>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="md:col-span-3 p-6 sm:p-10">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold tracking-tight">Masuk ke Sistem</h2>
              <p className="text-sm ui-muted mt-1">
                Gunakan akun staf bengkel Anda untuk melanjutkan pekerjaan.
              </p>
            </div>
            <ThemeToggle compact />
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 p-3.5 rounded-[11px] st-DANGER flex items-start gap-2.5 text-sm font-medium"
            >
              <AlertCircle
                className="w-4 h-4 mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-semibold ui-muted mb-1.5"
              >
                Email Staf
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 ui-muted absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@bengkel.id"
                  className="ui-input w-full min-h-[44px] pl-10 pr-4 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold ui-muted mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 ui-muted absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="ui-input w-full min-h-[44px] pl-10 pr-11 py-2.5 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg ui-muted hover:opacity-80"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="ui-btn-primary w-full min-h-[46px] flex items-center justify-center gap-2 py-2.5 px-4 text-sm"
            >
              <span>{loading ? "Memverifikasi..." : "Masuk"}</span>
            </button>
          </form>

          {/* Quick-fill Demo Accounts (dapat dimatikan dengan NEXT_PUBLIC_DEMO_MODE=false) */}
          {showDemoAccounts && (
            <div className="mt-7 pt-6 border-t ui-divider">
              <div className="flex items-center gap-1.5 text-xs font-semibold ui-muted mb-3">
                <Shield
                  className="w-3.5 h-3.5"
                  style={{ color: "var(--accent)" }}
                  aria-hidden="true"
                />
                <span>Akses Cepat Akun Demo (Klik untuk mengisi otomatis)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map((acc) => {
                  const selected = email === acc.email;
                  return (
                    <button
                      key={acc.email}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        setEmail(acc.email);
                        setPassword("bengkel123");
                        setError(null);
                      }}
                      className={`pay-card min-h-[48px] text-left p-3 text-xs ${
                        selected ? "is-picked" : ""
                      }`}
                    >
                      <p className="font-bold">{acc.role}</p>
                      <p className="text-[11px] ui-muted truncate mt-0.5">
                        {acc.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen ui-canvas flex items-center justify-center p-4">
          <p className="text-sm ui-muted">Memuat halaman masuk...</p>
        </main>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
