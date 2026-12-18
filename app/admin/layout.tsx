import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminNav } from "@/components/admin/admin-nav";
import { getPageAdmin } from "@/lib/auth/admin-page";
import { readDemoAccounts } from "@/lib/auth/demo";

export const metadata: Metadata = { robots: { index: false, follow: false } };

async function AdminBar() {
  // Tanpa sesi, halaman di bawahnya sudah mengarahkan ke /masuk.
  const admin = await getPageAdmin();
  return admin ? <AdminNav adminName={admin} /> : null;
}

// Layout tidak dirender ulang saat pindah halaman, jadi penjaganya dipasang di
// setiap halaman lewat `requireAdminPage`.
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <>
      <Suspense fallback={<div className="h-11 bg-navy" />}>
        <AdminBar />
      </Suspense>
      {readDemoAccounts(process.env) ? (
        <p className="bg-tint px-4 py-2 text-center text-sm">
          Mode akun dummy: data bisa dilihat, tetapi perubahan ditolak server.
        </p>
      ) : null}
      {children}
    </>
  );
}
