import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { LoginForm } from "@/components/masuk/login-form";
import { getDemoAdmin } from "@/lib/auth/demo-session";

export const metadata: Metadata = {
  title: "Masuk admin",
  robots: { index: false, follow: false },
};

/** Admin yang sesinya masih berlaku tidak perlu mengisi form lagi. */
async function SkipIfSignedIn() {
  if (await getDemoAdmin()) redirect("/admin/pertandingan");
  return null;
}

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="font-display text-5xl leading-none font-bold text-navy sm:text-6xl">
        Masuk admin
      </h1>
      <p className="mt-3 text-muted">
        Untuk pengelola liga yang mengatur tim, jadwal, skor, dan patungan.
      </p>
      <LoginForm />
      <Suspense fallback={null}>
        <SkipIfSignedIn />
      </Suspense>
    </div>
  );
}
