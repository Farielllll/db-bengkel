"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, ArrowLeft } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  return (
    <main className="min-h-screen ui-canvas flex items-center justify-center p-6">
      <div className="w-full max-w-md ui-float p-8 text-center space-y-5">
        <div className="w-12 h-12 rounded-2xl st-DANGER mx-auto flex items-center justify-center">
          <AlertTriangle className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <p className="font-tech text-xs font-semibold uppercase tracking-widest ui-danger-text">
            Terjadi Kendala
          </p>
          <h1 className="text-xl font-bold tracking-tight">
            Halaman gagal dimuat
          </h1>
          <p className="text-sm ui-muted">
            Terjadi kesalahan tak terduga saat memuat data. Coba muat ulang halaman atau kembali ke Dashboard.
          </p>
        </div>
        <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => reset()}
            className="ui-btn-primary min-h-[44px] inline-flex items-center gap-2 px-5 text-sm"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            Coba Lagi
          </button>
          <Link
            href="/dashboard"
            className="ui-btn-soft min-h-[44px] inline-flex items-center gap-2 px-4 text-sm"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Ke Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
