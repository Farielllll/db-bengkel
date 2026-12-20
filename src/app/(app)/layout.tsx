import React from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/AppShell";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  let lowStockCount = 0;
  try {
    const parts = await prisma.sukuCadang.findMany({
      where: { aktif: true },
      select: { stokSaatIni: true, stokMinimum: true },
    });
    lowStockCount = parts.filter((p) => p.stokSaatIni <= p.stokMinimum).length;
  } catch {
    lowStockCount = 0;
  }

  return (
    <AppShell user={user} lowStockCount={lowStockCount}>
      {children}
    </AppShell>
  );
}
