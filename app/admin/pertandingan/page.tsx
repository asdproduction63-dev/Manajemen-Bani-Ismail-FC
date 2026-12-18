import type { Metadata } from "next";
import { Suspense } from "react";

import { MatchManager } from "@/components/admin/match-manager";
import { requireAdminPage } from "@/lib/auth/admin-page";
import { getAdminMatches } from "@/lib/data/admin-matches";

export const metadata: Metadata = { title: "Kelola pertandingan" };

async function MatchesContent() {
  await requireAdminPage();
  const data = await getAdminMatches();

  if (!data) {
    return (
      <div className="border-y border-line py-6">
        <p className="font-semibold">Belum ada musim aktif.</p>
        <p className="mt-1 text-muted">
          Pertandingan bisa diatur setelah ada musim yang aktif.
        </p>
      </div>
    );
  }

  return (
    <MatchManager
      initialMatches={data.matches}
      teams={data.teams}
      players={data.players}
      transfers={data.transfers}
      initialGoals={data.goals}
      seasonName={data.seasonName}
      now={new Date().toISOString()}
    />
  );
}

export default function MatchesAdminPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <Suspense
        fallback={
          <div role="status">
            <p className="sr-only">Memuat pertandingan</p>
            <div aria-hidden="true" className="space-y-3">
              <div className="h-14 w-80 max-w-full bone" />
              <div className="h-16 bone" />
              <div className="h-16 bone" />
              <div className="h-16 bone" />
            </div>
          </div>
        }
      >
        <MatchesContent />
      </Suspense>
    </div>
  );
}
