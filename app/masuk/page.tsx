import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { LoginForm } from "@/components/masuk/login-form";
import { getPageAdmin } from "@/lib/auth/admin-page";
import { getMemberSession } from "@/lib/auth/member";

export const metadata: Metadata = {
  title: "Masuk",
  robots: { index: false, follow: false },
};

/** Yang sesinya masih berlaku tidak perlu mengisi form lagi. */
async function SkipIfSignedIn() {
  if (await getPageAdmin()) redirect("/admin/pertandingan");
  if (await getMemberSession()) redirect("/pemain");
  return null;
}

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="title-page">Masuk</h1>
      <p className="mt-3 text-muted">
        Untuk pemain yang ingin ikut series, dan untuk admin yang mengatur tim,
        jadwal, skor, dan patungan.
      </p>
      <LoginForm />
      <Suspense fallback={null}>
        <SkipIfSignedIn />
      </Suspense>
    </div>
  );
}
