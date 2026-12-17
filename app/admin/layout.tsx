import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminNav } from "@/components/admin/admin-nav";
import { getDemoAdmin } from "@/lib/auth/demo-session";

export const metadata: Metadata = { robots: { index: false, follow: false } };

async function AdminBar() {
  // Tanpa sesi, halaman di bawahnya sudah mengarahkan ke /masuk.
  const admin = await getDemoAdmin();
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
      <p className="bg-tint px-4 py-2 text-center text-sm">
        Halaman percobaan. Perubahan belum tersimpan dan hilang saat halaman
        dimuat ulang.
      </p>
      {children}
    </>
  );
}
