import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { SignUpForm } from "@/components/pemain/sign-up-form";
import { getMemberSession } from "@/lib/auth/member";
import { getDb } from "@/lib/db";
import { queryClaimablePlayers } from "@/lib/db/queries/members";

export const metadata: Metadata = {
  title: "Daftar akun pemain",
  robots: { index: false, follow: false },
};

async function SignUpContent() {
  await connection();
  if (await getMemberSession()) redirect("/pemain");
  return <SignUpForm players={await queryClaimablePlayers(getDb())} />;
}

export default function SignUpPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="title-page">Daftar akun pemain</h1>
      <p className="mt-3 text-muted">
        Dengan akun, kamu bisa ikut series, menarik nama sebelum batas, dan
        melihat jarak dari rumah ke lapangan.
      </p>
      <Suspense
        fallback={
          <div role="status" className="mt-8">
            <p className="sr-only">Memuat form</p>
            <div aria-hidden="true" className="space-y-4">
              <div className="h-16 bone" />
              <div className="h-16 bone" />
              <div className="h-16 bone" />
            </div>
          </div>
        }
      >
        <SignUpContent />
      </Suspense>
    </div>
  );
}
