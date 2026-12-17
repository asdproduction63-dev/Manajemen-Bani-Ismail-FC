import type { Metadata } from "next";
import { Suspense } from "react";

import { BillManager } from "@/components/admin/bill-manager";
import { requireAdminPage } from "@/lib/auth/demo-session";
import { getAdminBills } from "@/lib/data/admin-bills";
import { getAdminMatches } from "@/lib/data/admin-matches";
import { todayInJakarta } from "@/lib/format";

export const metadata: Metadata = { title: "Kelola patungan" };

async function BillsContent() {
  await requireAdminPage();
  const [data, matchData] = await Promise.all([
    getAdminBills(),
    getAdminMatches(),
  ]);
  if (!data) {
    return (
      <>
        <h1 className="font-display text-5xl leading-none font-bold text-navy sm:text-6xl">
          Kelola patungan
        </h1>
        <div className="mt-8 border-y border-line py-6">
          <p className="font-semibold">Belum ada musim aktif.</p>
          <p className="mt-1 text-muted">
            Tagihan bisa dibuat setelah ada musim yang aktif.
          </p>
        </div>
      </>
    );
  }
  return (
    <BillManager
      initialBills={data.bills}
      teams={data.teams}
      players={data.players}
      matches={matchData?.matches ?? []}
      seasonName={data.seasonName}
      today={todayInJakarta()}
    />
  );
}

export default function BillsAdminPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <Suspense
        fallback={
          <div role="status">
            <p className="sr-only">Memuat tagihan</p>
            <div aria-hidden="true" className="space-y-4">
              <div className="h-14 w-60 max-w-full rounded-[4px] bg-tint" />
              <div className="h-16 rounded-[4px] bg-tint" />
              <div className="h-16 rounded-[4px] bg-tint" />
            </div>
          </div>
        }
      >
        <BillsContent />
      </Suspense>
    </div>
  );
}
