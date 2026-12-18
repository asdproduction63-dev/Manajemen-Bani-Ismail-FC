import type { Metadata } from "next";
import { Suspense } from "react";

import { TeamManager } from "@/components/admin/team-manager";
import { requireAdminPage } from "@/lib/auth/admin-page";
import { getSquads, getTeams } from "@/lib/data/teams";

export const metadata: Metadata = { title: "Kelola tim" };

async function TeamsContent() {
  await requireAdminPage();
  const [teams, players] = await Promise.all([getTeams(), getSquads()]);
  return <TeamManager initialTeams={teams} initialPlayers={players} />;
}

export default function TeamsAdminPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <Suspense
        fallback={
          <div role="status">
            <p className="sr-only">Memuat tim</p>
            <div aria-hidden="true" className="space-y-4">
              <div className="h-14 w-60 max-w-full bone" />
              <div className="h-16 bone" />
              <div className="h-16 bone" />
            </div>
          </div>
        }
      >
        <TeamsContent />
      </Suspense>
    </div>
  );
}
