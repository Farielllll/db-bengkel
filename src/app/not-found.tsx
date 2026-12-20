import React from "react";
import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";

export default function NotFound() {
  return (
    <main className="min-h-screen ui-canvas flex items-center justify-center p-6">
      <div className="w-full max-w-md ui-float p-8 text-center space-y-5">
        <div className="flex justify-center">
          <BrandMark size={48} />
        </div>
        <div className="space-y-1.5">
          <p className="font-tech text-xs font-semibold uppercase tracking-widest ui-accent-text">
            404 · Halaman Tidak Ditemukan
          </p>
          <h1 className="text-xl font-bold tracking-tight">
            Halaman yang dicari tidak tersedia
          </h1>
          <p className="text-sm ui-muted">
            Alamat URL mungkin salah ketik atau data yang dituju sudah dipindahkan.
          </p>
        </div>
        <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
          <Link
            href="/dashboard"
            className="ui-btn-primary min-h-[44px] inline-flex items-center gap-2 px-5 text-sm"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Kembali ke Dashboard
          </Link>
          <Link
            href="/servis"
            className="ui-btn-soft min-h-[44px] inline-flex items-center gap-2 px-4 text-sm"
          >
            <Compass className="w-4 h-4" aria-hidden="true" />
            Daftar Servis
          </Link>
        </div>
      </div>
    </main>
  );
}
